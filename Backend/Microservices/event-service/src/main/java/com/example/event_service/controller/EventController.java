package com.example.event_service.controller;

import com.example.event_service.client.ClubClient;
import com.example.event_service.client.VenueClient;
import com.example.event_service.dto.ClubDto;
import com.example.event_service.dto.EventDetailsResponse;
import com.example.event_service.dto.EventRequest;
import com.example.event_service.dto.EventResponse;
import com.example.event_service.dto.VenueDto;
import com.example.event_service.entity.EventStatus;
import com.example.event_service.service.EventService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/events")
@Tag(name = "Event", description = "Gestion des événements et communication synchrone")
public class EventController {

    private final EventService eventService;
    private final ClubClient clubClient;
    private final VenueClient venueClient;

    public EventController(EventService eventService, ClubClient clubClient, VenueClient venueClient) {
        this.eventService = eventService;
        this.clubClient = clubClient;
        this.venueClient = venueClient;
    }

    @Operation(summary = "Démonstration OpenFeign : récupérer un club par ID depuis club-service")
    @ApiResponse(responseCode = "200", description = "Club trouvé")
    @ApiResponse(responseCode = "404", description = "Club introuvable")
    @ApiResponse(responseCode = "503", description = "club-service indisponible")
    @GetMapping("/club/{clubId}")
    public ClubDto getClub(@PathVariable Long clubId) {
        return clubClient.findById(clubId);
    }

    @Operation(summary = "Démonstration OpenFeign : récupérer un lieu par ID depuis venue-service")
    @ApiResponse(responseCode = "200", description = "Lieu trouvé")
    @ApiResponse(responseCode = "404", description = "Lieu introuvable")
    @ApiResponse(responseCode = "503", description = "venue-service indisponible")
    @GetMapping("/venue/{venueId}")
    public VenueDto getVenue(@PathVariable Long venueId) {
        return venueClient.findById(venueId);
    }

    @Operation(summary = "Lister les événements avec filtres optionnels")
    @GetMapping
    public List<EventResponse> getAllEvents(
            @RequestParam(required = false) Long clubId,
            @RequestParam(required = false) Long venueId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) EventStatus status) {
        return eventService.findAll(clubId, venueId, categoryId, status);
    }

    @Operation(summary = "Récupérer un événement enrichi avec les détails Club et Venue (OpenFeign)")
    @ApiResponse(responseCode = "200", description = "Événement trouvé")
    @ApiResponse(responseCode = "404", description = "Événement, club ou lieu introuvable")
    @ApiResponse(responseCode = "503", description = "Service distant indisponible")
    @GetMapping("/{id}")
    public EventDetailsResponse getEventById(@PathVariable Long id) {
        return eventService.findDetailsById(id);
    }

    @Operation(summary = "Créer un événement (vérifie Club, Venue, capacité, créneau et catégorie)")
    @ApiResponse(responseCode = "201", description = "Événement créé")
    @ApiResponse(responseCode = "400", description = "Données ou dates invalides")
    @ApiResponse(responseCode = "404", description = "Club, lieu ou catégorie introuvable")
    @ApiResponse(responseCode = "409", description = "Conflit métier (statut, capacité ou créneau)")
    @PostMapping
    public ResponseEntity<EventResponse> createEvent(@Valid @RequestBody EventRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(eventService.create(request));
    }

    @Operation(summary = "Modifier un événement existant")
    @PutMapping("/{id}")
    public EventResponse updateEvent(@PathVariable Long id, @Valid @RequestBody EventRequest request) {
        return eventService.update(id, request);
    }

    @Operation(summary = "Publier un événement (DRAFT -> PUBLISHED)")
    @PatchMapping("/{id}/publish")
    public EventResponse publishEvent(@PathVariable Long id) {
        return eventService.publish(id);
    }

    @Operation(summary = "Annuler un événement (status -> CANCELLED)")
    @PatchMapping("/{id}/cancel")
    public EventResponse cancelEvent(@PathVariable Long id) {
        return eventService.cancel(id);
    }

    @Operation(summary = "Supprimer un événement")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEvent(@PathVariable Long id) {
        eventService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
