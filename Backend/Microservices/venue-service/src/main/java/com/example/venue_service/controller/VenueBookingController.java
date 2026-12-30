package com.example.venue_service.controller;

import com.example.venue_service.model.VenueBooking;
import com.example.venue_service.service.VenueService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/venues/bookings")
@Tag(name = "VenueBooking", description = "CRUD des réservations de salles")
public class VenueBookingController {

    private final VenueService venueService;

    public VenueBookingController(VenueService venueService) {
        this.venueService = venueService;
    }

    @Operation(summary = "Lister toutes les réservations")
    @GetMapping
    public List<VenueBooking> getAllBookings() {
        return venueService.findAllBookings();
    }

    @Operation(summary = "Récupérer une réservation par ID")
    @GetMapping("/{id}")
    public VenueBooking getBookingById(@PathVariable Long id) {
        return venueService.findBookingById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Réservation introuvable : " + id));
    }

    @Operation(summary = "Créer une réservation de salle")
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PostMapping
    public ResponseEntity<VenueBooking> createBooking(@Valid @RequestBody VenueBooking booking) {
        return ResponseEntity.status(HttpStatus.CREATED).body(venueService.createBooking(booking));
    }

    @Operation(summary = "Modifier une réservation de salle")
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PutMapping("/{id}")
    public VenueBooking updateBooking(@PathVariable Long id, @Valid @RequestBody VenueBooking booking) {
        return venueService.updateBooking(id, booking)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Réservation introuvable : " + id));
    }

    @Operation(summary = "Libérer une réservation de salle")
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PutMapping("/{id}/release")
    public VenueBooking releaseBooking(@PathVariable Long id) {
        return venueService.releaseBooking(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Réservation introuvable : " + id));
    }

    @Operation(summary = "Supprimer une réservation")
    @PreAuthorize("hasRole('admin')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBooking(@PathVariable Long id) {
        if (!venueService.deleteBooking(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Réservation introuvable : " + id);
        }
        return ResponseEntity.noContent().build();
    }
}
