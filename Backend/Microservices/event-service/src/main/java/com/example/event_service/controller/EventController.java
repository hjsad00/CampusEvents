package com.example.event_service.controller;

import com.example.event_service.dto.ClubDTO;
import com.example.event_service.model.Event;
import com.example.event_service.service.EventService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/events")
@Tag(name = "Event", description = "Gestion des événements")
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @Operation(summary = "Lister tous les événements")
    @GetMapping
    public List<Event> getAllEvents() {
        return eventService.findAll();
    }

    @Operation(summary = "Récupérer un événement par son ID")
    @ApiResponse(responseCode = "200", description = "Événement trouvé")
    @ApiResponse(responseCode = "404", description = "Événement introuvable")
    @GetMapping("/{id}")
    public Event getEventById(@PathVariable Long id) {
        return eventService.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Événement introuvable : " + id));
    }

    @Operation(summary = "Créer un nouvel événement")
    @ApiResponse(responseCode = "201", description = "Événement créé")
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PostMapping
    public ResponseEntity<Event> createEvent(@Valid @RequestBody Event event) {
        return ResponseEntity.status(HttpStatus.CREATED).body(eventService.create(event));
    }

    @Operation(summary = "Modifier un événement existant")
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PutMapping("/{id}")
    public Event updateEvent(@PathVariable Long id, @Valid @RequestBody Event event) {
        return eventService.update(id, event)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Événement introuvable : " + id));
    }

    @Operation(summary = "Publier un événement")
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PutMapping("/{id}/publish")
    public Event publishEvent(@PathVariable Long id) {
        return eventService.publishEvent(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Événement introuvable : " + id));
    }

    @Operation(summary = "Annuler un événement")
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PutMapping("/{id}/cancel")
    public Event cancelEvent(@PathVariable Long id) {
        return eventService.cancelEvent(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Événement introuvable : " + id));
    }

    @Operation(summary = "Supprimer un événement")
    @ApiResponse(responseCode = "204", description = "Événement supprimé")
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEvent(@PathVariable Long id) {
        if (!eventService.delete(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Événement introuvable : " + id);
        }
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Récupérer le club organisateur d'un événement via OpenFeign (club-service)")
    @ApiResponse(responseCode = "200", description = "Club récupéré depuis club-service")
    @GetMapping("/{id}/club")
    public ResponseEntity<ClubDTO> getEventClub(@PathVariable Long id) {
        Event event = eventService.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Événement introuvable : " + id));
        if (event.getClubId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Aucun clubId associé à cet événement");
        }
        return ResponseEntity.ok(eventService.getClubDetails(event.getClubId()));
    }

    @Operation(summary = "Vérifier la disponibilité de venue-service via OpenFeign")
    @ApiResponse(responseCode = "200", description = "venue-service joignable")
    @GetMapping("/venue-check")
    public ResponseEntity<String> checkVenue() {
        return ResponseEntity.ok(eventService.checkVenueService());
    }
}
