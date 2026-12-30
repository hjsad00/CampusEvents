package com.example.venue_service.controller;

import com.example.venue_service.model.Venue;
import com.example.venue_service.service.VenueService;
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
@RequestMapping("/api/venues")
@Tag(name = "Venue", description = "CRUD des salles et amphis")
public class VenueController {

    private final VenueService venueService;

    public VenueController(VenueService venueService) {
        this.venueService = venueService;
    }

    @Operation(summary = "Lister toutes les salles")
    @GetMapping
    public List<Venue> getAllVenues() {
        return venueService.findAllVenues();
    }

    @Operation(summary = "Récupérer une salle par son ID")
    @ApiResponse(responseCode = "200", description = "Salle trouvée")
    @ApiResponse(responseCode = "404", description = "Salle introuvable")
    @GetMapping("/{id}")
    public Venue getVenueById(@PathVariable Long id) {
        return venueService.findVenueById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Salle introuvable : " + id));
    }

    @Operation(summary = "Créer une nouvelle salle")
    @ApiResponse(responseCode = "201", description = "Salle créée")
    @PreAuthorize("hasRole('admin')")
    @PostMapping
    public ResponseEntity<Venue> createVenue(@Valid @RequestBody Venue venue) {
        return ResponseEntity.status(HttpStatus.CREATED).body(venueService.createVenue(venue));
    }

    @Operation(summary = "Modifier une salle existante")
    @PreAuthorize("hasRole('admin')")
    @PutMapping("/{id}")
    public Venue updateVenue(@PathVariable Long id, @Valid @RequestBody Venue venue) {
        return venueService.updateVenue(id, venue)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Salle introuvable : " + id));
    }

    @Operation(summary = "Supprimer une salle")
    @ApiResponse(responseCode = "204", description = "Salle supprimée")
    @PreAuthorize("hasRole('admin')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteVenue(@PathVariable Long id) {
        if (!venueService.deleteVenue(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Salle introuvable : " + id);
        }
        return ResponseEntity.noContent().build();
    }
}
