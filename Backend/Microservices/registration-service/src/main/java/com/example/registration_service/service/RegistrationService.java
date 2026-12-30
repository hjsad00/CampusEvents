package com.example.registration_service.service;

import com.example.registration_service.client.EventClient;
import com.example.registration_service.dto.EventDTO;
import com.example.registration_service.model.Registration;
import com.example.registration_service.model.Ticket;
import com.example.registration_service.repository.RegistrationRepository;
import com.example.registration_service.repository.TicketRepository;
import feign.FeignException;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class RegistrationService {

    private static final Logger log = LoggerFactory.getLogger(RegistrationService.class);

    private final RegistrationRepository registrationRepository;
    private final TicketRepository ticketRepository;
    private final EventClient eventClient;

    public RegistrationService(RegistrationRepository registrationRepository,
                               TicketRepository ticketRepository,
                               EventClient eventClient) {
        this.registrationRepository = registrationRepository;
        this.ticketRepository = ticketRepository;
        this.eventClient = eventClient;
    }

    @PostConstruct
    public void initData() {
        if (registrationRepository.count() == 0) {
            Registration r1 = registrationRepository.save(new Registration(
                    null, 1L, "student-1", "CONFIRMED", null, LocalDateTime.now()));
            registrationRepository.save(new Registration(
                    null, 1L, "student-2", "WAITLISTED", 1, LocalDateTime.now()));

            String code = "TKT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            ticketRepository.save(new Ticket(
                    null, r1.getId(), code, "QR:" + r1.getId() + ":" + code, "VALID",
                    LocalDateTime.now(), null, null));
        }
    }

    // --- Registrations CRUD ---
    public List<Registration> findAll() {
        return registrationRepository.findAll();
    }

    public Optional<Registration> findById(Long id) {
        return registrationRepository.findById(id);
    }

    public List<Registration> findByEventId(Long eventId) {
        return registrationRepository.findByEventId(eventId);
    }

    public List<Registration> findByUserId(String userId) {
        return registrationRepository.findByUserId(userId);
    }

    public Registration create(Registration registration) {
        registration.setId(null);

        if (registration.getEventId() != null) {
            try {
                EventDTO event = eventClient.getEventById(registration.getEventId());
                if (event != null) {
                    if ("CANCELLED".equalsIgnoreCase(event.getStatut())) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                                "Impossible de s'inscrire à un événement annulé");
                    }
                    if (event.getMaxParticipants() != null && event.getMaxParticipants() > 0) {
                        long confirmed = registrationRepository.countByEventIdAndStatusIgnoreCase(
                                registration.getEventId(), "CONFIRMED");
                        if (confirmed >= event.getMaxParticipants()
                                && !"CANCELLED".equalsIgnoreCase(registration.getStatus())) {
                            long waitlisted = registrationRepository.countByEventIdAndStatusIgnoreCase(
                                    registration.getEventId(), "WAITLISTED");
                            registration.setStatus("WAITLISTED");
                            if (registration.getPosition() == null) {
                                registration.setPosition((int) waitlisted + 1);
                            }
                        }
                    }
                }
            } catch (FeignException.NotFound ex) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Événement introuvable : " + registration.getEventId());
            } catch (ResponseStatusException ex) {
                throw ex;
            } catch (Exception ex) {
                log.warn("event-service indisponible lors de la vérification de l'événement {} : {}",
                        registration.getEventId(), ex.getMessage());
            }
        }

        registration.register();
        Registration saved = registrationRepository.save(registration);

        if (saved.isConfirmed()) {
            issueTicketFor(saved.getId());
        }
        return saved;
    }

    public EventDTO getEventDetails(Long eventId) {
        return eventClient.getEventById(eventId);
    }

    public Optional<Registration> update(Long id, Registration updated) {
        return registrationRepository.findById(id).map(existing -> {
            existing.setEventId(updated.getEventId());
            existing.setUserId(updated.getUserId());
            if (updated.getStatus() != null) existing.setStatus(updated.getStatus());
            existing.setPosition(updated.getPosition());
            return registrationRepository.save(existing);
        });
    }

    public Optional<Registration> cancel(Long id) {
        return registrationRepository.findById(id).map(existing -> {
            existing.cancel();
            ticketRepository.findByRegistrationId(id).ifPresent(ticket -> {
                ticket.setStatus("CANCELLED");
                ticketRepository.save(ticket);
            });
            return registrationRepository.save(existing);
        });
    }

    public Optional<Registration> promote(Long id) {
        return registrationRepository.findById(id).map(existing -> {
            existing.promote();
            Registration saved = registrationRepository.save(existing);
            if (ticketRepository.findByRegistrationId(id).isEmpty()) {
                issueTicketFor(saved.getId());
            }
            return saved;
        });
    }

    public boolean delete(Long id) {
        if (!registrationRepository.existsById(id)) return false;
        ticketRepository.findByRegistrationId(id).ifPresent(t -> ticketRepository.deleteById(t.getId()));
        registrationRepository.deleteById(id);
        return true;
    }

    // --- Tickets CRUD ---
    private Ticket issueTicketFor(Long registrationId) {
        String code = "TKT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        Ticket ticket = new Ticket(
                null, registrationId, code, "QR:" + registrationId + ":" + code,
                "VALID", LocalDateTime.now(), null, null);
        return ticketRepository.save(ticket);
    }

    public List<Ticket> findAllTickets() {
        return ticketRepository.findAll();
    }

    public Optional<Ticket> findTicketById(Long id) {
        return ticketRepository.findById(id);
    }

    public Optional<Ticket> findTicketByRegistrationId(Long registrationId) {
        return ticketRepository.findByRegistrationId(registrationId);
    }

    public Ticket createTicket(Ticket ticket) {
        ticket.setId(null);
        if (ticket.getCode() == null || ticket.getCode().isBlank()) {
            ticket.setCode("TKT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        }
        if (ticket.getQrPayload() == null || ticket.getQrPayload().isBlank()) {
            ticket.setQrPayload("QR:" + ticket.getRegistrationId() + ":" + ticket.getCode());
        }
        if (ticket.getStatus() == null || ticket.getStatus().isBlank()) {
            ticket.setStatus("VALID");
        }
        if (ticket.getIssuedAt() == null) {
            ticket.setIssuedAt(LocalDateTime.now());
        }
        return ticketRepository.save(ticket);
    }

    public Optional<Ticket> updateTicket(Long id, Ticket updated) {
        return ticketRepository.findById(id).map(existing -> {
            if (updated.getStatus() != null) existing.setStatus(updated.getStatus());
            if (updated.getQrPayload() != null) existing.setQrPayload(updated.getQrPayload());
            return ticketRepository.save(existing);
        });
    }

    public Optional<Ticket> checkInTicket(Long id, String managerId) {
        return ticketRepository.findById(id).map(existing -> {
            existing.checkIn(managerId);
            return ticketRepository.save(existing);
        });
    }

    public boolean deleteTicket(Long id) {
        if (!ticketRepository.existsById(id)) return false;
        ticketRepository.deleteById(id);
        return true;
    }
}
