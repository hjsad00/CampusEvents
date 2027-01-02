package com.example.registration_service.service;

import com.example.registration_service.client.EventClient;
import com.example.registration_service.dto.EventDTO;
import com.example.registration_service.dto.RegistrationRequest;
import com.example.registration_service.dto.RegistrationResponse;
import com.example.registration_service.dto.RegistrationUpdateRequest;
import com.example.registration_service.dto.TicketRequest;
import com.example.registration_service.dto.TicketResponse;
import com.example.registration_service.exception.ConflictException;
import com.example.registration_service.exception.RemoteEventNotFoundException;
import com.example.registration_service.model.Registration;
import com.example.registration_service.model.RegistrationStatus;
import com.example.registration_service.model.Ticket;
import com.example.registration_service.model.TicketStatus;
import com.example.registration_service.repository.RegistrationRepository;
import com.example.registration_service.repository.TicketRepository;
import feign.FeignException;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;

@Service
public class RegistrationService {

    private static final Logger log = LoggerFactory.getLogger(RegistrationService.class);

    private final RegistrationRepository registrationRepository;
    private final TicketRepository ticketRepository;
    private final EventClient eventClient;
    private final TransactionTemplate transactionTemplate;
    private final ConcurrentHashMap<Long, ReentrantLock> eventLocks = new ConcurrentHashMap<>();

    public RegistrationService(RegistrationRepository registrationRepository,
                               TicketRepository ticketRepository,
                               EventClient eventClient,
                               TransactionTemplate transactionTemplate) {
        this.registrationRepository = registrationRepository;
        this.ticketRepository = ticketRepository;
        this.eventClient = eventClient;
        this.transactionTemplate = transactionTemplate;
    }

    @PostConstruct
    public void initData() {
        if (registrationRepository.count() == 0) {
            Registration r1 = registrationRepository.save(new Registration(
                    null, 1L, "student-1", RegistrationStatus.CONFIRMED, null, LocalDateTime.now()));
            registrationRepository.save(new Registration(
                    null, 1L, "student-2", RegistrationStatus.WAITLISTED, 1, LocalDateTime.now()));

            String code = "TKT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            ticketRepository.save(new Ticket(
                    null, r1.getId(), code, "QR:" + r1.getId() + ":" + code, TicketStatus.VALID,
                    LocalDateTime.now(), null, null));
            return;
        }

        // Assure le remplissage de activeKey pour les données déjà présentes dans la base Docker
        registrationRepository.findAll().stream()
                .filter(reg -> !reg.isCancelled() && reg.getActiveKey() == null)
                .forEach(reg -> {
                    reg.syncActiveKey();
                    try {
                        registrationRepository.save(reg);
                    } catch (DataIntegrityViolationException ex) {
                        log.warn("Doublon actif préexistant détecté pour l'inscription {} : {}",
                                reg.getId(), ex.getMessage());
                    }
                });
    }

    // --- Registrations Queries ---

    public List<RegistrationResponse> findRegistrations(Long eventId, String userId,
                                                        String currentUserId, boolean privileged) {
        if (!privileged && userId != null && !userId.isBlank() && !userId.equals(currentUserId)) {
            throw new AccessDeniedException("Accès refusé aux inscriptions d'un autre étudiant");
        }

        List<Registration> results;
        boolean hasEvent = eventId != null;
        boolean hasUser = userId != null && !userId.isBlank();

        if (hasEvent && hasUser) {
            results = registrationRepository.findByEventIdAndUserId(eventId, userId);
        } else if (hasEvent) {
            results = registrationRepository.findByEventId(eventId);
        } else if (hasUser) {
            results = registrationRepository.findByUserId(userId);
        } else {
            results = registrationRepository.findAll();
        }

        return results.stream()
                .map(reg -> privileged
                        ? RegistrationResponse.from(reg)
                        : RegistrationResponse.maskedForStudent(reg, currentUserId))
                .toList();
    }

    public RegistrationResponse findByIdWithEvent(Long id, String currentUserId, boolean privileged) {
        Registration reg = registrationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Inscription introuvable : " + id));

        if (!privileged && !reg.getUserId().equals(currentUserId)) {
            throw new AccessDeniedException("Accès refusé au détail de l'inscription d'un autre étudiant");
        }

        EventDTO event = fetchEventOrThrow(reg.getEventId());
        return RegistrationResponse.from(reg, event);
    }

    public List<RegistrationResponse> findByEventId(Long eventId, String currentUserId, boolean privileged) {
        return registrationRepository.findByEventId(eventId).stream()
                .map(reg -> privileged
                        ? RegistrationResponse.from(reg)
                        : RegistrationResponse.maskedForStudent(reg, currentUserId))
                .toList();
    }

    public List<RegistrationResponse> findByUserId(String userId, String currentUserId, boolean privileged) {
        if (!privileged && !userId.equals(currentUserId)) {
            throw new AccessDeniedException("Accès refusé aux inscriptions d'un autre étudiant");
        }
        return registrationRepository.findByUserId(userId).stream()
                .map(RegistrationResponse::from)
                .toList();
    }

    public EventDTO getEventDetails(Long eventId) {
        return fetchEventOrThrow(eventId);
    }

    // --- Registrations Mutations ---

    public RegistrationResponse create(RegistrationRequest request, String authenticatedUserId) {
        Long eventId = request.getEventId();
        EventDTO event = fetchEventOrThrow(eventId);

        if ("CANCELLED".equalsIgnoreCase(event.getStatut())) {
            throw new ConflictException("Impossible de s'inscrire à un événement annulé");
        }

        ReentrantLock lock = lockForEvent(eventId);
        lock.lock();
        try {
            return transactionTemplate.execute(status -> {
                registrationRepository.findAllByEventIdWithLock(eventId);

                if (registrationRepository.existsByEventIdAndUserIdAndStatusNot(
                        eventId, authenticatedUserId, RegistrationStatus.CANCELLED)) {
                    throw new ConflictException(
                            "Inscription active déjà existante pour cet événement");
                }

                Registration registration = new Registration();
                registration.setEventId(eventId);
                registration.setUserId(authenticatedUserId);

                LocalDateTime now = LocalDateTime.now();
                boolean shouldWaitlist = isEventFull(eventId, event.getMaxParticipants());
                if (shouldWaitlist) {
                    int nextPosition = nextWaitlistPosition(eventId);
                    registration.waitlist(nextPosition, now);
                } else {
                    registration.confirm(now);
                }

                Registration saved = registrationRepository.saveAndFlush(registration);
                if (saved.isConfirmed()) {
                    issueTicketFor(saved.getId());
                }
                return RegistrationResponse.from(saved, event);
            });
        } finally {
            lock.unlock();
        }
    }

    public RegistrationResponse update(Long id, RegistrationUpdateRequest updated) {
        Registration existing = registrationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Inscription introuvable : " + id));

        ReentrantLock lock = lockForEvent(existing.getEventId());
        lock.lock();
        try {
            return transactionTemplate.execute(status -> {
                Registration target = registrationRepository.findById(id)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "Inscription introuvable : " + id));

                if (updated.getEventId() != null) {
                    target.setEventId(updated.getEventId());
                }
                if (updated.getUserId() != null && !updated.getUserId().isBlank()) {
                    target.setUserId(updated.getUserId());
                }
                if (updated.getStatus() != null) {
                    target.setStatus(updated.getStatus());
                }
                target.setPosition(updated.getPosition());
                if (target.isCancelled()) {
                    ticketRepository.findByRegistrationId(target.getId()).ifPresent(ticket -> {
                        ticket.setStatus(TicketStatus.CANCELLED);
                        ticketRepository.save(ticket);
                    });
                } else if (target.isConfirmed() && ticketRepository.findByRegistrationId(target.getId()).isEmpty()) {
                    issueTicketFor(target.getId());
                }

                Registration saved = registrationRepository.saveAndFlush(target);
                return RegistrationResponse.from(saved);
            });
        } finally {
            lock.unlock();
        }
    }

    public RegistrationResponse cancel(Long id, String currentUserId, boolean privileged) {
        Registration existing = registrationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Inscription introuvable : " + id));

        if (!privileged && !existing.getUserId().equals(currentUserId)) {
            throw new AccessDeniedException("Vous ne pouvez pas annuler l'inscription d'un autre étudiant");
        }

        ReentrantLock lock = lockForEvent(existing.getEventId());
        lock.lock();
        try {
            return transactionTemplate.execute(status -> {
                registrationRepository.findAllByEventIdWithLock(existing.getEventId());

                Registration target = registrationRepository.findById(id)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "Inscription introuvable : " + id));

                if (target.isCancelled()) {
                    throw new ConflictException("Cette inscription est déjà annulée");
                }

                boolean freedConfirmedSpot = target.isConfirmed();
                target.cancel();
                Registration cancelled = registrationRepository.saveAndFlush(target);

                ticketRepository.findByRegistrationId(id).ifPresent(ticket -> {
                    ticket.setStatus(TicketStatus.CANCELLED);
                    ticketRepository.save(ticket);
                });

                if (freedConfirmedSpot) {
                    registrationRepository
                            .findFirstByEventIdAndStatusOrderByPositionAscRegisteredAtAscIdAsc(
                                    cancelled.getEventId(), RegistrationStatus.WAITLISTED)
                            .ifPresent(nextInQueue -> {
                                nextInQueue.promote();
                                Registration promoted = registrationRepository.saveAndFlush(nextInQueue);
                                if (ticketRepository.findByRegistrationId(promoted.getId()).isEmpty()) {
                                    issueTicketFor(promoted.getId());
                                }
                                log.info("Promotion automatique de l'inscription {} (user={}) suite à l'annulation {}",
                                        promoted.getId(), promoted.getUserId(), cancelled.getId());
                            });
                }

                renumberWaitlist(cancelled.getEventId());
                return RegistrationResponse.from(cancelled);
            });
        } finally {
            lock.unlock();
        }
    }

    public RegistrationResponse promote(Long id) {
        Registration existing = registrationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Inscription introuvable : " + id));

        ReentrantLock lock = lockForEvent(existing.getEventId());
        lock.lock();
        try {
            return transactionTemplate.execute(status -> {
                registrationRepository.findAllByEventIdWithLock(existing.getEventId());

                Registration target = registrationRepository.findById(id)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "Inscription introuvable : " + id));

                if (target.isCancelled()) {
                    throw new ConflictException("Impossible de promouvoir une inscription annulée");
                }

                target.promote();
                Registration saved = registrationRepository.saveAndFlush(target);
                if (ticketRepository.findByRegistrationId(saved.getId()).isEmpty()) {
                    issueTicketFor(saved.getId());
                }
                renumberWaitlist(saved.getEventId());
                return RegistrationResponse.from(saved);
            });
        } finally {
            lock.unlock();
        }
    }

    public void delete(Long id) {
        if (!registrationRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Inscription introuvable : " + id);
        }
        ticketRepository.findByRegistrationId(id).ifPresent(t -> ticketRepository.deleteById(t.getId()));
        registrationRepository.deleteById(id);
    }

    // --- Tickets CRUD ---

    public List<TicketResponse> findTickets(String currentUserId, boolean privileged) {
        if (privileged) {
            return ticketRepository.findAll().stream()
                    .map(TicketResponse::from)
                    .toList();
        }
        List<Long> myRegIds = registrationRepository.findByUserId(currentUserId).stream()
                .map(Registration::getId)
                .toList();
        if (myRegIds.isEmpty()) {
            return List.of();
        }
        return ticketRepository.findByRegistrationIdIn(myRegIds).stream()
                .map(TicketResponse::from)
                .toList();
    }

    public TicketResponse findTicketById(Long id, String currentUserId, boolean privileged) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Billet introuvable : " + id));

        if (!privileged) {
            Registration reg = registrationRepository.findById(ticket.getRegistrationId()).orElse(null);
            if (reg == null || !reg.getUserId().equals(currentUserId)) {
                throw new AccessDeniedException("Accès refusé au billet d'un autre étudiant");
            }
        }
        return TicketResponse.from(ticket);
    }

    public TicketResponse findTicketByRegistrationId(Long registrationId, String currentUserId, boolean privileged) {
        Registration reg = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Inscription introuvable : " + registrationId));

        if (!privileged && !reg.getUserId().equals(currentUserId)) {
            throw new AccessDeniedException("Accès refusé au billet d'un autre étudiant");
        }

        Ticket ticket = ticketRepository.findByRegistrationId(registrationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Billet introuvable pour l'inscription : " + registrationId));
        return TicketResponse.from(ticket);
    }

    public TicketResponse createTicket(TicketRequest request) {
        if (!registrationRepository.existsById(request.getRegistrationId())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Inscription introuvable : " + request.getRegistrationId());
        }
        String code = "TKT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        String qrPayload = (request.getQrPayload() != null && !request.getQrPayload().isBlank())
                ? request.getQrPayload()
                : "QR:" + request.getRegistrationId() + ":" + code;
        TicketStatus ticketStatus = request.getStatus() != null ? request.getStatus() : TicketStatus.VALID;

        Ticket ticket = new Ticket(
                null,
                request.getRegistrationId(),
                code,
                qrPayload,
                ticketStatus,
                LocalDateTime.now(),
                null,
                null
        );
        return TicketResponse.from(ticketRepository.save(ticket));
    }

    public TicketResponse updateTicket(Long id, TicketRequest updated) {
        Ticket existing = ticketRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Billet introuvable : " + id));
        if (updated.getStatus() != null) {
            existing.setStatus(updated.getStatus());
        }
        if (updated.getQrPayload() != null && !updated.getQrPayload().isBlank()) {
            existing.setQrPayload(updated.getQrPayload());
        }
        return TicketResponse.from(ticketRepository.save(existing));
    }

    public TicketResponse checkInTicket(Long id, String managerId) {
        Ticket existing = ticketRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Billet introuvable : " + id));
        if (!existing.isValid()) {
            throw new ConflictException("Le billet " + existing.getCode()
                    + " ne peut pas être validé (statut actuel : " + existing.getStatus() + ")");
        }
        existing.checkIn(managerId);
        return TicketResponse.from(ticketRepository.save(existing));
    }

    public void deleteTicket(Long id) {
        if (!ticketRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Billet introuvable : " + id);
        }
        ticketRepository.deleteById(id);
    }

    // --- Helpers ---

    private EventDTO fetchEventOrThrow(Long eventId) {
        try {
            EventDTO event = eventClient.getEventById(eventId);
            if (event == null) {
                throw new RemoteEventNotFoundException("Événement introuvable : " + eventId);
            }
            return event;
        } catch (FeignException.NotFound ex) {
            throw new RemoteEventNotFoundException("Événement introuvable : " + eventId);
        }
    }

    private boolean isEventFull(Long eventId, Integer maxParticipants) {
        if (maxParticipants == null || maxParticipants <= 0) {
            return false;
        }
        long confirmed = registrationRepository.countByEventIdAndStatus(eventId, RegistrationStatus.CONFIRMED);
        return confirmed >= maxParticipants;
    }

    private int nextWaitlistPosition(Long eventId) {
        long waitlisted = registrationRepository.countByEventIdAndStatus(eventId, RegistrationStatus.WAITLISTED);
        return (int) waitlisted + 1;
    }

    private void renumberWaitlist(Long eventId) {
        List<Registration> waitlisted = registrationRepository
                .findByEventIdAndStatusOrderByPositionAscRegisteredAtAscIdAsc(eventId, RegistrationStatus.WAITLISTED);
        int pos = 1;
        for (Registration reg : waitlisted) {
            if (!Integer.valueOf(pos).equals(reg.getPosition())) {
                reg.setPosition(pos);
                registrationRepository.save(reg);
            }
            pos++;
        }
    }

    private Ticket issueTicketFor(Long registrationId) {
        String code = "TKT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        Ticket ticket = new Ticket(
                null,
                registrationId,
                code,
                "QR:" + registrationId + ":" + code,
                TicketStatus.VALID,
                LocalDateTime.now(),
                null,
                null
        );
        return ticketRepository.save(ticket);
    }

    private ReentrantLock lockForEvent(Long eventId) {
        return eventLocks.computeIfAbsent(eventId, ignored -> new ReentrantLock());
    }
}
