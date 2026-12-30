package com.example.club_service.controller;

import com.example.club_service.model.ValidationRequest;
import com.example.club_service.service.ClubService;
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
@RequestMapping("/api/clubs/validations")
@Tag(name = "ValidationRequest", description = "CRUD des demandes de validation de clubs")
public class ValidationRequestController {

    private final ClubService clubService;

    public ValidationRequestController(ClubService clubService) {
        this.clubService = clubService;
    }

    @Operation(summary = "Lister toutes les demandes de validation")
    @GetMapping
    public List<ValidationRequest> getAllValidations() {
        return clubService.findAllValidations();
    }

    @Operation(summary = "Récupérer une demande de validation par ID")
    @GetMapping("/{id}")
    public ValidationRequest getValidationById(@PathVariable Long id) {
        return clubService.findValidationById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Demande introuvable : " + id));
    }

    @Operation(summary = "Créer une demande de validation")
    @PostMapping
    public ResponseEntity<ValidationRequest> createValidation(@Valid @RequestBody ValidationRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(clubService.createValidation(req));
    }

    @Operation(summary = "Modifier une demande de validation")
    @PutMapping("/{id}")
    public ValidationRequest updateValidation(@PathVariable Long id, @Valid @RequestBody ValidationRequest req) {
        return clubService.updateValidation(id, req)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Demande introuvable : " + id));
    }

    @Operation(summary = "Approuver une demande de validation")
    @PreAuthorize("hasRole('admin')")
    @PutMapping("/{id}/approve")
    public ValidationRequest approve(@PathVariable Long id, @RequestParam(defaultValue = "admin") String adminId) {
        return clubService.approveValidation(id, adminId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Demande introuvable : " + id));
    }

    @Operation(summary = "Rejeter une demande de validation")
    @PreAuthorize("hasRole('admin')")
    @PutMapping("/{id}/reject")
    public ValidationRequest reject(@PathVariable Long id,
                                    @RequestParam(defaultValue = "admin") String adminId,
                                    @RequestParam(defaultValue = "Rejetée") String comment) {
        return clubService.rejectValidation(id, adminId, comment)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Demande introuvable : " + id));
    }

    @Operation(summary = "Supprimer une demande de validation")
    @PreAuthorize("hasRole('admin')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteValidation(@PathVariable Long id) {
        if (!clubService.deleteValidation(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Demande introuvable : " + id);
        }
        return ResponseEntity.noContent().build();
    }
}
