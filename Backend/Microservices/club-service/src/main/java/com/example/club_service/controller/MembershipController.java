package com.example.club_service.controller;

import com.example.club_service.model.Membership;
import com.example.club_service.service.ClubService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/clubs/memberships")
@Tag(name = "Membership", description = "CRUD des adhésions aux clubs")
public class MembershipController {

    private final ClubService clubService;

    public MembershipController(ClubService clubService) {
        this.clubService = clubService;
    }

    @Operation(summary = "Lister toutes les adhésions")
    @GetMapping
    public List<Membership> getAllMemberships() {
        return clubService.findAllMemberships();
    }

    @Operation(summary = "Lister les adhésions d'un club")
    @GetMapping("/club/{clubId}")
    public List<Membership> getMembershipsByClub(@PathVariable Long clubId) {
        return clubService.findMembershipsByClub(clubId);
    }

    @Operation(summary = "Récupérer une adhésion par ID")
    @GetMapping("/{id}")
    public Membership getMembershipById(@PathVariable Long id) {
        return clubService.findMembershipById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Adhésion introuvable : " + id));
    }

    @Operation(summary = "Créer une adhésion")
    @PostMapping
    public ResponseEntity<Membership> createMembership(@Valid @RequestBody Membership membership) {
        return ResponseEntity.status(HttpStatus.CREATED).body(clubService.createMembership(membership));
    }

    @Operation(summary = "Modifier une adhésion")
    @PutMapping("/{id}")
    public Membership updateMembership(@PathVariable Long id, @Valid @RequestBody Membership membership) {
        return clubService.updateMembership(id, membership)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Adhésion introuvable : " + id));
    }

    @Operation(summary = "Supprimer une adhésion")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMembership(@PathVariable Long id) {
        if (!clubService.deleteMembership(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Adhésion introuvable : " + id);
        }
        return ResponseEntity.noContent().build();
    }
}
