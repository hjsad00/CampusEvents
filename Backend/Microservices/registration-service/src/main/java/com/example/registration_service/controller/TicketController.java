package com.example.registration_service.controller;

import com.example.registration_service.dto.TicketRequest;
import com.example.registration_service.dto.TicketResponse;
import com.example.registration_service.service.RegistrationService;
import io.swagger.v3.oas.annotations.Operation;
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
@RequestMapping("/api/registrations/tickets")
@Tag(name = "Ticket", description = "CRUD et check-in des billets QR")
public class TicketController {

    private final RegistrationService registrationService;

    public TicketController(RegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @Operation(summary = "Lister les billets (tous pour admin/club_manager, seulement les siens pour un étudiant)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Billets récupérés"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant ou invalide")
    })
    @GetMapping
    public List<TicketResponse> getAllTickets(
            @AuthenticationPrincipal Jwt jwt,
            Authentication authentication) {
        return registrationService.findTickets(extractUserId(jwt), isPrivileged(authentication));
    }

    @Operation(summary = "Récupérer un billet par ID")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Billet trouvé"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant"),
            @ApiResponse(responseCode = "403", description = "Accès refusé au billet d'un autre étudiant"),
            @ApiResponse(responseCode = "404", description = "Billet introuvable")
    })
    @GetMapping("/{id}")
    public TicketResponse getTicketById(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt,
            Authentication authentication) {
        return registrationService.findTicketById(id, extractUserId(jwt), isPrivileged(authentication));
    }

    @Operation(summary = "Récupérer le billet associé à une inscription")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Billet trouvé"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant"),
            @ApiResponse(responseCode = "403", description = "Accès refusé au billet d'un autre étudiant"),
            @ApiResponse(responseCode = "404", description = "Inscription ou billet introuvable")
    })
    @GetMapping("/registration/{registrationId}")
    public TicketResponse getTicketByRegistration(
            @PathVariable Long registrationId,
            @AuthenticationPrincipal Jwt jwt,
            Authentication authentication) {
        return registrationService.findTicketByRegistrationId(
                registrationId,
                extractUserId(jwt),
                isPrivileged(authentication)
        );
    }

    @Operation(summary = "Créer un billet manuellement (admin / club_manager)")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Billet créé"),
            @ApiResponse(responseCode = "400", description = "Requête invalide"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant"),
            @ApiResponse(responseCode = "403", description = "Droits insuffisants"),
            @ApiResponse(responseCode = "404", description = "Inscription introuvable")
    })
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PostMapping
    public ResponseEntity<TicketResponse> createTicket(@Valid @RequestBody TicketRequest ticket) {
        return ResponseEntity.status(HttpStatus.CREATED).body(registrationService.createTicket(ticket));
    }

    @Operation(summary = "Modifier un billet (admin / club_manager)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Billet modifié"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant"),
            @ApiResponse(responseCode = "403", description = "Droits insuffisants"),
            @ApiResponse(responseCode = "404", description = "Billet introuvable")
    })
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PutMapping("/{id}")
    public TicketResponse updateTicket(@PathVariable Long id, @RequestBody TicketRequest ticket) {
        return registrationService.updateTicket(id, ticket);
    }

    @Operation(summary = "Valider le check-in d'un billet (passe à USED, admin / club_manager)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Check-in validé"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant"),
            @ApiResponse(responseCode = "403", description = "Droits insuffisants"),
            @ApiResponse(responseCode = "404", description = "Billet introuvable"),
            @ApiResponse(responseCode = "409", description = "Billet déjà utilisé ou annulé")
    })
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PutMapping("/{id}/checkin")
    public TicketResponse checkInTicket(
            @PathVariable Long id,
            @RequestParam(required = false) String managerId,
            @AuthenticationPrincipal Jwt jwt) {
        String resolvedManager = (managerId != null && !managerId.isBlank())
                ? managerId
                : extractUserId(jwt);
        return registrationService.checkInTicket(id, resolvedManager);
    }

    @Operation(summary = "Supprimer un billet (admin / club_manager)")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Billet supprimé"),
            @ApiResponse(responseCode = "401", description = "Jeton JWT manquant"),
            @ApiResponse(responseCode = "403", description = "Droits insuffisants"),
            @ApiResponse(responseCode = "404", description = "Billet introuvable")
    })
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTicket(@PathVariable Long id) {
        registrationService.deleteTicket(id);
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
