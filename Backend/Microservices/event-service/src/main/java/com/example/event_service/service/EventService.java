package com.example.event_service.service;

import com.example.event_service.client.ClubClient;
import com.example.event_service.client.VenueClient;
import com.example.event_service.dto.ClubDto;
import com.example.event_service.dto.EventDetailsResponse;
import com.example.event_service.dto.EventRequest;
import com.example.event_service.dto.EventResponse;
import com.example.event_service.dto.VenueDto;
import com.example.event_service.entity.Category;
import com.example.event_service.entity.Event;
import com.example.event_service.entity.EventStatus;
import com.example.event_service.exception.BusinessConflictException;
import com.example.event_service.exception.InvalidRequestException;
import com.example.event_service.exception.ResourceNotFoundException;
import com.example.event_service.repository.EventRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class EventService {

    private final EventRepository eventRepository;
    private final CategoryService categoryService;
    private final ClubClient clubClient;
    private final VenueClient venueClient;

    public EventService(
            EventRepository eventRepository,
            CategoryService categoryService,
            ClubClient clubClient,
            VenueClient venueClient) {
        this.eventRepository = eventRepository;
        this.categoryService = categoryService;
        this.clubClient = clubClient;
        this.venueClient = venueClient;
    }

    public List<EventResponse> findAll(Long clubId, Long venueId, Long categoryId, EventStatus status) {
        return eventRepository.findByFilters(clubId, venueId, categoryId, status).stream()
                .map(EventResponse::from)
                .toList();
    }

    /**
     * Fetches the event enriched with remote Club and Venue details via OpenFeign.
     */
    public EventDetailsResponse findDetailsById(Long id) {
        Event event = findEntityById(id);
        ClubDto club = clubClient.findById(event.getClubId());
        VenueDto venue = venueClient.findById(event.getVenueId());
        return EventDetailsResponse.from(event, club, venue);
    }

    public EventResponse create(EventRequest request) {
        Category category = validateAndResolveDependencies(request, null);

        Event event = new Event();
        applyRequest(event, request, category);
        event.setStatus(EventStatus.DRAFT);

        return EventResponse.from(eventRepository.save(event));
    }

    public EventResponse update(Long id, EventRequest request) {
        Event existing = findEntityById(id);
        if (existing.getStatus() == EventStatus.CANCELLED) {
            throw new BusinessConflictException("Impossible de modifier un événement annulé.");
        }

        Category category = validateAndResolveDependencies(request, id);
        applyRequest(existing, request, category);

        return EventResponse.from(eventRepository.save(existing));
    }

    public EventResponse publish(Long id) {
        Event event = findEntityById(id);
        event.publish();
        return EventResponse.from(eventRepository.save(event));
    }

    public EventResponse cancel(Long id) {
        Event event = findEntityById(id);
        event.cancel();
        return EventResponse.from(eventRepository.save(event));
    }

    public void delete(Long id) {
        Event event = findEntityById(id);
        eventRepository.delete(event);
    }

    private Event findEntityById(Long id) {
        return eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Événement introuvable avec l'id : " + id));
    }

    private Category validateAndResolveDependencies(EventRequest request, Long excludeEventId) {
        validateDates(request.startDate(), request.endDate());

        // Rule 1: Club must exist and be ACTIVE (remote Feign call)
        ClubDto club = clubClient.findById(request.clubId());
        if (club == null) {
            throw new ResourceNotFoundException("Club introuvable avec l'id : " + request.clubId());
        }
        if (club.status() != null && !"ACTIVE".equalsIgnoreCase(club.status())) {
            throw new BusinessConflictException("Le club n'est pas actif (statut : " + club.status() + ").");
        }

        // Rule 2 & 3: Venue must exist, be ACTIVE, and have enough capacity (remote Feign call)
        VenueDto venue = venueClient.findById(request.venueId());
        if (venue == null) {
            throw new ResourceNotFoundException("Lieu introuvable avec l'id : " + request.venueId());
        }
        if (venue.status() != null && !"ACTIVE".equalsIgnoreCase(venue.status())) {
            throw new BusinessConflictException("Le lieu n'est pas disponible (statut : " + venue.status() + ").");
        }
        if (venue.capacity() != null && request.maxParticipants() > venue.capacity()) {
            throw new BusinessConflictException(
                    "Le nombre maximal de participants (" + request.maxParticipants()
                            + ") dépasse la capacité du lieu (" + venue.capacity() + ").");
        }

        // Rule 4: No overlapping non-cancelled event in the same venue
        boolean conflict = eventRepository.existsOverlappingEvent(
                request.venueId(), request.startDate(), request.endDate(), excludeEventId);
        if (conflict) {
            throw new BusinessConflictException("Un autre événement est déjà prévu dans ce lieu sur ce créneau.");
        }

        // Rule 5: Category must exist locally
        return categoryService.findById(request.categoryId());
    }

    private void validateDates(LocalDateTime startDate, LocalDateTime endDate) {
        if (startDate.isBefore(LocalDateTime.now())) {
            throw new InvalidRequestException("La date de début ne peut pas être dans le passé.");
        }
        if (!endDate.isAfter(startDate)) {
            throw new InvalidRequestException("La date de fin doit être postérieure à la date de début.");
        }
    }

    private void applyRequest(Event event, EventRequest request, Category category) {
        event.setTitle(request.title().trim());
        event.setDescription(request.description());
        event.setStartDate(request.startDate());
        event.setEndDate(request.endDate());
        event.setClubId(request.clubId());
        event.setVenueId(request.venueId());
        event.setVenueBookingId(request.venueBookingId());
        event.setMaxParticipants(request.maxParticipants());
        event.setCreatedBy(request.createdBy());
        event.setCategory(category);
    }
}
