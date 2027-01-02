package com.example.registration_service.controller;

import com.example.registration_service.dto.EventDTO;
import com.example.registration_service.dto.RegistrationRequest;
import com.example.registration_service.dto.RegistrationResponse;
import com.example.registration_service.dto.RegistrationUpdateRequest;
import com.example.registration_service.service.RegistrationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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

    @Operation(summary = "Lister les inscriptions (filtres optionnels eventId et userId)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Liste récupérée (userId des tiers masqué pour un étudiant)"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant ou invalide"),
            @ApiResponse(responseCode = "403", description = "Consultation filtrée sur un autre étudiant interdite")
    })
    @GetMapping
    public List<RegistrationResponse> getAllRegistrations(
            @Parameter(description = "Filtrer par identifiant d'événement")
            @RequestParam(required = false) Long eventId,
            @Parameter(description = "Filtrer par identifiant d'utilisateur")
            @RequestParam(required = false) String userId,
            @AuthenticationPrincipal Jwt jwt,
            Authentication authentication) {
        return registrationService.findRegistrations(
                eventId,
                userId,
                extractUserId(jwt),
                isPrivileged(authentication)
        );
    }

    @Operation(summary = "Récupérer une inscription par ID avec les détails de son événement")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Inscription et événement trouvés"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant ou invalide"),
            @ApiResponse(responseCode = "403", description = "Accès interdit à l'inscription d'un autre étudiant"),
            @ApiResponse(responseCode = "404", description = "Inscription ou événement introuvable"),
            @ApiResponse(responseCode = "502", description = "Réponse JSON invalide d'event-service"),
            @ApiResponse(responseCode = "503", description = "event-service indisponible")
    })
    @GetMapping("/{id}")
    public RegistrationResponse getRegistrationById(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt,
            Authentication authentication) {
        return registrationService.findByIdWithEvent(id, extractUserId(jwt), isPrivileged(authentication));
    }

    @Operation(summary = "Lister les inscriptions d'un événement")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Liste récupérée (userId des tiers masqué pour un étudiant)"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant ou invalide")
    })
    @GetMapping("/event/{eventId}")
    public List<RegistrationResponse> getByEvent(
            @PathVariable Long eventId,
            @AuthenticationPrincipal Jwt jwt,
            Authentication authentication) {
        return registrationService.findByEventId(eventId, extractUserId(jwt), isPrivileged(authentication));
    }

    @Operation(summary = "Récupérer les détails d'un événement via OpenFeign (event-service)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Événement récupéré depuis event-service"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT refusé"),
            @ApiResponse(responseCode = "403", description = "Accès refusé par event-service"),
            @ApiResponse(responseCode = "404", description = "Événement introuvable"),
            @ApiResponse(responseCode = "502", description = "Réponse JSON illisible d'event-service"),
            @ApiResponse(responseCode = "503", description = "event-service indisponible")
    })
    @GetMapping("/event/{eventId}/details")
    public EventDTO getEventDetails(@PathVariable Long eventId) {
        return registrationService.getEventDetails(eventId);
    }

    @Operation(summary = "Lister les inscriptions d'un étudiant")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Inscriptions récupérées"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant ou invalide"),
            @ApiResponse(responseCode = "403", description = "Accès interdit aux inscriptions d'un autre étudiant")
    })
    @GetMapping("/user/{userId}")
    public List<RegistrationResponse> getByUser(
            @PathVariable String userId,
            @AuthenticationPrincipal Jwt jwt,
            Authentication authentication) {
        return registrationService.findByUserId(userId, extractUserId(jwt), isPrivileged(authentication));
    }

    @Operation(summary = "Créer une inscription (userId extrait du JWT, génère un billet si CONFIRMED)")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Inscription créée"),
            @ApiResponse(responseCode = "400", description = "Requête invalide"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant ou invalide"),
            @ApiResponse(responseCode = "403", description = "Accès refusé"),
            @ApiResponse(responseCode = "404", description = "Événement introuvable"),
            @ApiResponse(responseCode = "409", description = "Événement annulé ou inscription active en double"),
            @ApiResponse(responseCode = "502", description = "Réponse JSON illisible d'event-service"),
            @ApiResponse(responseCode = "503", description = "event-service indisponible")
    })
    @PostMapping
    public ResponseEntity<RegistrationResponse> createRegistration(
            @Valid @RequestBody RegistrationRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        RegistrationResponse created = registrationService.create(request, extractUserId(jwt));
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @Operation(summary = "Modifier une inscription (admin / club_manager)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Inscription modifiée"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant"),
            @ApiResponse(responseCode = "403", description = "Droits insuffisants"),
            @ApiResponse(responseCode = "404", description = "Inscription introuvable"),
            @ApiResponse(responseCode = "409", description = "Conflit d'unicité")
    })
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PutMapping("/{id}")
    public RegistrationResponse updateRegistration(
            @PathVariable Long id,
            @Valid @RequestBody RegistrationUpdateRequest registration) {
        return registrationService.update(id, registration);
    }

    @Operation(summary = "Annuler une inscription (et promouvoir la première personne en attente)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Inscription annulée"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant"),
            @ApiResponse(responseCode = "403", description = "Interdit d'annuler l'inscription d'un autre étudiant"),
            @ApiResponse(responseCode = "404", description = "Inscription introuvable"),
            @ApiResponse(responseCode = "409", description = "Inscription déjà annulée")
    })
    @PutMapping("/{id}/cancel")
    public RegistrationResponse cancelRegistration(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt,
            Authentication authentication) {
        return registrationService.cancel(id, extractUserId(jwt), isPrivileged(authentication));
    }

    @Operation(summary = "Promouvoir une inscription en liste d'attente vers CONFIRMED (admin / club_manager)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Inscription promue et billet créé"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant"),
            @ApiResponse(responseCode = "403", description = "Droits insuffisants"),
            @ApiResponse(responseCode = "404", description = "Inscription introuvable"),
            @ApiResponse(responseCode = "409", description = "Inscription annulée")
    })
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PutMapping("/{id}/promote")
    public RegistrationResponse promoteRegistration(@PathVariable Long id) {
        return registrationService.promote(id);
    }

    @Operation(summary = "Supprimer une inscription (admin / club_manager)")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Inscription supprimée"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant"),
            @ApiResponse(responseCode = "403", description = "Droits insuffisants"),
            @ApiResponse(responseCode = "404", description = "Inscription introuvable")
    })
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRegistration(@PathVariable Long id) {
        registrationService.delete(id);
        return ResponseEntity.noContent().build();
    }

    private String extractUserId(Jwt jwt) {
        if (jwt == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Jeton JWT manquant");
        }
        String preferredUsername = jwt.getClaimAsString("preferred_username");
        if (preferredUsername != null && !preferredUsername.isBlank()) {
            return preferredUsername;
        }
        String subject = jwt.getSubject();
        if (subject != null && !subject.isBlank()) {
            return subject;
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiant utilisateur absent du JWT");
    }

    private boolean isPrivileged(Authentication authentication) {
        if (authentication == null) {
            return false;
        }
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(auth -> "ROLE_admin".equalsIgnoreCase(auth)
                        || "ROLE_club_manager".equalsIgnoreCase(auth));
    }
}
