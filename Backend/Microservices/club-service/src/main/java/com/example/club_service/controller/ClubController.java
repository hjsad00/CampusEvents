package com.example.club_service.controller;

import com.example.club_service.model.Club;
import com.example.club_service.service.ClubService;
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
@RequestMapping("/api/clubs")
@Tag(name = "Club", description = "Gestion des clubs")
public class ClubController {

    private final ClubService clubService;

    public ClubController(ClubService clubService) {
        this.clubService = clubService;
    }

    @Operation(summary = "Lister tous les clubs")
    @GetMapping
    public List<Club> getAllClubs() {
        return clubService.findAll();
    }

    @Operation(summary = "Récupérer un club par son ID")
    @ApiResponse(responseCode = "200", description = "Club trouvé")
    @ApiResponse(responseCode = "404", description = "Club introuvable")
    @GetMapping("/{id}")
    public Club getClubById(@PathVariable Long id) {
        return clubService.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Club introuvable : " + id));
    }

    @Operation(summary = "Créer un nouveau club")
    @ApiResponse(responseCode = "201", description = "Club créé")
    @PostMapping
    public ResponseEntity<Club> createClub(@Valid @RequestBody Club club) {
        return ResponseEntity.status(HttpStatus.CREATED).body(clubService.create(club));
    }

    @Operation(summary = "Modifier un club existant")
    @PreAuthorize("hasAnyRole('club_manager', 'admin')")
    @PutMapping("/{id}")
    public Club updateClub(@PathVariable Long id, @Valid @RequestBody Club club) {
        return clubService.update(id, club)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Club introuvable : " + id));
    }

    @Operation(summary = "Valider un club")
    @PreAuthorize("hasRole('admin')")
    @PutMapping("/{id}/validate")
    public Club validateClub(@PathVariable Long id) {
        return clubService.validateClub(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Club introuvable : " + id));
    }

    @Operation(summary = "Suspendre un club")
    @PreAuthorize("hasRole('admin')")
    @PutMapping("/{id}/suspend")
    public Club suspendClub(@PathVariable Long id) {
        return clubService.suspendClub(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Club introuvable : " + id));
    }

    @Operation(summary = "Supprimer un club")
    @ApiResponse(responseCode = "204", description = "Club supprimé")
    @PreAuthorize("hasRole('admin')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteClub(@PathVariable Long id) {
        if (!clubService.delete(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Club introuvable : " + id);
        }
        return ResponseEntity.noContent().build();
    }
}
