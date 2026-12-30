package com.example.registration_service.controller;

import com.example.registration_service.model.Ticket;
import com.example.registration_service.service.RegistrationService;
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
@RequestMapping("/api/registrations/tickets")
@Tag(name = "Ticket", description = "CRUD et check-in des billets QR")
public class TicketController {

    private final RegistrationService registrationService;

    public TicketController(RegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @Operation(summary = "Lister tous les billets")
    @GetMapping
    public List<Ticket> getAllTickets() {
        return registrationService.findAllTickets();
    }

    @Operation(summary = "Récupérer un billet par ID")
    @GetMapping("/{id}")
    public Ticket getTicketById(@PathVariable Long id) {
        return registrationService.findTicketById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Billet introuvable : " + id));
    }

    @Operation(summary = "Récupérer le billet associé à une inscription")
    @GetMapping("/registration/{registrationId}")
    public Ticket getTicketByRegistration(@PathVariable Long registrationId) {
        return registrationService.findTicketByRegistrationId(registrationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Billet introuvable pour l'inscription : " + registrationId));
    }

    @Operation(summary = "Créer un billet manuellement")
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PostMapping
    public ResponseEntity<Ticket> createTicket(@Valid @RequestBody Ticket ticket) {
        return ResponseEntity.status(HttpStatus.CREATED).body(registrationService.createTicket(ticket));
    }

    @Operation(summary = "Modifier un billet")
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PutMapping("/{id}")
    public Ticket updateTicket(@PathVariable Long id, @Valid @RequestBody Ticket ticket) {
        return registrationService.updateTicket(id, ticket)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Billet introuvable : " + id));
    }

    @Operation(summary = "Valider le check-in d'un billet (passe à USED)")
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PutMapping("/{id}/checkin")
    public Ticket checkInTicket(@PathVariable Long id, @RequestParam(defaultValue = "manager-1") String managerId) {
        return registrationService.checkInTicket(id, managerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Billet introuvable : " + id));
    }

    @Operation(summary = "Supprimer un billet")
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTicket(@PathVariable Long id) {
        if (!registrationService.deleteTicket(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Billet introuvable : " + id);
        }
        return ResponseEntity.noContent().build();
    }
}
