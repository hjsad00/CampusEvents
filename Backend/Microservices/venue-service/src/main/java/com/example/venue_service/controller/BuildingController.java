package com.example.venue_service.controller;

import com.example.venue_service.model.Building;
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
@RequestMapping("/api/venues/buildings")
@Tag(name = "Building", description = "CRUD des bâtiments")
public class BuildingController {

    private final VenueService venueService;

    public BuildingController(VenueService venueService) {
        this.venueService = venueService;
    }

    @Operation(summary = "Lister tous les bâtiments")
    @GetMapping
    public List<Building> getAllBuildings() {
        return venueService.findAllBuildings();
    }

    @Operation(summary = "Récupérer un bâtiment par ID")
    @GetMapping("/{id}")
    public Building getBuildingById(@PathVariable Long id) {
        return venueService.findBuildingById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bâtiment introuvable : " + id));
    }

    @Operation(summary = "Créer un bâtiment")
    @PreAuthorize("hasRole('admin')")
    @PostMapping
    public ResponseEntity<Building> createBuilding(@Valid @RequestBody Building building) {
        return ResponseEntity.status(HttpStatus.CREATED).body(venueService.createBuilding(building));
    }

    @Operation(summary = "Modifier un bâtiment")
    @PreAuthorize("hasRole('admin')")
    @PutMapping("/{id}")
    public Building updateBuilding(@PathVariable Long id, @Valid @RequestBody Building building) {
        return venueService.updateBuilding(id, building)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bâtiment introuvable : " + id));
    }

    @Operation(summary = "Supprimer un bâtiment")
    @PreAuthorize("hasRole('admin')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBuilding(@PathVariable Long id) {
        if (!venueService.deleteBuilding(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bâtiment introuvable : " + id);
        }
        return ResponseEntity.noContent().build();
    }
}
