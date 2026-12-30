package com.example.event_service.controller;

import com.example.event_service.model.Category;
import com.example.event_service.service.EventService;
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
@RequestMapping("/api/events/categories")
@Tag(name = "Category", description = "CRUD des catégories d'événements")
public class CategoryController {

    private final EventService eventService;

    public CategoryController(EventService eventService) {
        this.eventService = eventService;
    }

    @Operation(summary = "Lister toutes les catégories")
    @GetMapping
    public List<Category> getAllCategories() {
        return eventService.findAllCategories();
    }

    @Operation(summary = "Récupérer une catégorie par ID")
    @GetMapping("/{id}")
    public Category getCategoryById(@PathVariable Long id) {
        return eventService.findCategoryById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Catégorie introuvable : " + id));
    }

    @Operation(summary = "Créer une catégorie")
    @PreAuthorize("hasRole('admin')")
    @PostMapping
    public ResponseEntity<Category> createCategory(@Valid @RequestBody Category category) {
        return ResponseEntity.status(HttpStatus.CREATED).body(eventService.createCategory(category));
    }

    @Operation(summary = "Modifier une catégorie")
    @PreAuthorize("hasRole('admin')")
    @PutMapping("/{id}")
    public Category updateCategory(@PathVariable Long id, @Valid @RequestBody Category category) {
        return eventService.updateCategory(id, category)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Catégorie introuvable : " + id));
    }

    @Operation(summary = "Supprimer une catégorie")
    @PreAuthorize("hasRole('admin')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCategory(@PathVariable Long id) {
        if (!eventService.deleteCategory(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Catégorie introuvable : " + id);
        }
        return ResponseEntity.noContent().build();
    }
}
