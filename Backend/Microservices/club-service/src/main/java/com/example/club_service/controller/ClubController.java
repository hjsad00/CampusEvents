package com.example.club_service.controller;

import com.example.club_service.model.Club;
import com.example.club_service.service.ClubService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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
    public ResponseEntity<Club> createClub(@RequestBody Club club) {
        return ResponseEntity.status(HttpStatus.CREATED).body(clubService.create(club));
    }
}
