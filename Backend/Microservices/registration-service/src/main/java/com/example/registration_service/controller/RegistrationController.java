package com.example.registration_service.controller;

import com.example.registration_service.dto.EventDTO;
import com.example.registration_service.model.Registration;
import com.example.registration_service.service.RegistrationService;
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
@RequestMapping("/api/registrations")
@Tag(name = "Registration", description = "CRUD des inscriptions aux événements")
public class RegistrationController {

    private final RegistrationService registrationService;

    public RegistrationController(RegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @Operation(summary = "Lister toutes les inscriptions")
    @GetMapping
    public List<Registration> getAllRegistrations() {
        return registrationService.findAll();
    }

    @Operation(summary = "Récupérer une inscription par ID")
    @ApiResponse(responseCode = "200", description = "Inscription trouvée")
    @ApiResponse(responseCode = "404", description = "Inscription introuvable")
    @GetMapping("/{id}")
    public Registration getRegistrationById(@PathVariable Long id) {
        return registrationService.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inscription introuvable : " + id));
    }

    @Operation(summary = "Lister les inscriptions d'un événement")
    @GetMapping("/event/{eventId}")
    public List<Registration> getByEvent(@PathVariable Long eventId) {
        return registrationService.findByEventId(eventId);
    }

    @Operation(summary = "Récupérer les détails d'un événement via OpenFeign (event-service)")
    @ApiResponse(responseCode = "200", description = "Événement récupéré depuis event-service")
    @ApiResponse(responseCode = "404", description = "Événement introuvable")
    @ApiResponse(responseCode = "503", description = "event-service indisponible")
    @GetMapping("/event/{eventId}/details")
    public EventDTO getEventDetails(@PathVariable Long eventId) {
        return registrationService.getEventDetails(eventId);
    }

    @Operation(summary = "Lister les inscriptions d'un étudiant")
    @GetMapping("/user/{userId}")
    public List<Registration> getByUser(@PathVariable String userId) {
        return registrationService.findByUserId(userId);
    }

    @Operation(summary = "Créer une inscription (génère automatiquement un billet si CONFIRMED)")
    @ApiResponse(responseCode = "201", description = "Inscription créée")
    @PostMapping
    public ResponseEntity<Registration> createRegistration(@Valid @RequestBody Registration registration) {
        return ResponseEntity.status(HttpStatus.CREATED).body(registrationService.create(registration));
    }

    @Operation(summary = "Modifier une inscription")
    @PutMapping("/{id}")
    public Registration updateRegistration(@PathVariable Long id, @Valid @RequestBody Registration registration) {
        return registrationService.update(id, registration)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inscription introuvable : " + id));
    }

    @Operation(summary = "Annuler une inscription")
    @PutMapping("/{id}/cancel")
    public Registration cancelRegistration(@PathVariable Long id) {
        return registrationService.cancel(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inscription introuvable : " + id));
    }

    @Operation(summary = "Promouvoir une inscription en liste d'attente vers CONFIRMED")
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PutMapping("/{id}/promote")
    public Registration promoteRegistration(@PathVariable Long id) {
        return registrationService.promote(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inscription introuvable : " + id));
    }

    @Operation(summary = "Supprimer une inscription")
    @ApiResponse(responseCode = "204", description = "Inscription supprimée")
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRegistration(@PathVariable Long id) {
        if (!registrationService.delete(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Inscription introuvable : " + id);
        }
        return ResponseEntity.noContent().build();
    }
}
