package com.example.feedback_service.controller;

import com.example.feedback_service.dto.FeedbackRequest;
import com.example.feedback_service.dto.FeedbackResponse;
import com.example.feedback_service.service.FeedbackService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/feedbacks")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Feedback", description = "Gestion des feedbacks et avis sur les événements")
public class FeedbackController {

    private final FeedbackService feedbackService;

    // =========================================================
    // POST /api/feedbacks — Ajouter un feedback
    // =========================================================

    @Operation(summary = "Ajouter un feedback pour un événement")
    @ApiResponse(responseCode = "201", description = "Feedback créé avec succès")
    @PostMapping
    public ResponseEntity<FeedbackResponse> addFeedback(@Valid @RequestBody FeedbackRequest request) {
        log.info("POST /api/feedbacks — Création d'un feedback");
        FeedbackResponse response = feedbackService.addFeedback(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // =========================================================
    // GET /api/feedbacks — Afficher tous les feedbacks
    // =========================================================

    @Operation(summary = "Lister tous les feedbacks")
    @ApiResponse(responseCode = "200", description = "Liste des feedbacks récupérée")
    @GetMapping
    public ResponseEntity<List<FeedbackResponse>> getAllFeedbacks() {
        log.info("GET /api/feedbacks — Liste de tous les feedbacks");
        return ResponseEntity.ok(feedbackService.getAllFeedbacks());
    }

    // =========================================================
    // GET /api/feedbacks/{id} — Afficher un feedback par ID
    // =========================================================

    @Operation(summary = "Récupérer un feedback par son ID")
    @ApiResponse(responseCode = "200", description = "Feedback trouvé")
    @GetMapping("/{id}")
    public ResponseEntity<FeedbackResponse> getFeedbackById(@PathVariable Long id) {
        log.info("GET /api/feedbacks/{} — Détail du feedback", id);
        return ResponseEntity.ok(feedbackService.getFeedbackById(id));
    }

    // =========================================================
    // PUT /api/feedbacks/{id} — Modifier un feedback
    // =========================================================

    @Operation(summary = "Modifier un feedback existant")
    @ApiResponse(responseCode = "200", description = "Feedback modifié avec succès")
    @PutMapping("/{id}")
    public ResponseEntity<FeedbackResponse> updateFeedback(
            @PathVariable Long id,
            @Valid @RequestBody FeedbackRequest request) {
        log.info("PUT /api/feedbacks/{} — Modification du feedback", id);
        return ResponseEntity.ok(feedbackService.updateFeedback(id, request));
    }

    // =========================================================
    // DELETE /api/feedbacks/{id} — Supprimer un feedback
    // =========================================================

    @Operation(summary = "Supprimer un feedback par son ID")
    @ApiResponse(responseCode = "204", description = "Feedback supprimé avec succès")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteFeedback(@PathVariable Long id) {
        log.info("DELETE /api/feedbacks/{} — Suppression du feedback", id);
        feedbackService.deleteFeedback(id);
        return ResponseEntity.noContent().build();
    }

    // =========================================================
    // GET /api/feedbacks/event/{eventId} — Feedbacks d'un événement
    // =========================================================

    @Operation(summary = "Lister les feedbacks d'un événement")
    @ApiResponse(responseCode = "200", description = "Liste des feedbacks de l'événement")
    @GetMapping("/event/{eventId}")
    public ResponseEntity<List<FeedbackResponse>> getFeedbacksByEvent(@PathVariable Long eventId) {
        log.info("GET /api/feedbacks/event/{} — Feedbacks de l'événement", eventId);
        return ResponseEntity.ok(feedbackService.getFeedbacksByEventId(eventId));
    }

    // =========================================================
    // GET /api/feedbacks/hello — Endpoint de test (health check)
    // =========================================================

    @Operation(summary = "Vérifier la disponibilité du microservice Feedback")
    @ApiResponse(responseCode = "200", description = "Service Feedback opérationnel")
    @GetMapping("/hello")
    public ResponseEntity<String> hello() {
        return ResponseEntity.ok("Hello from feedback-service");
    }
}
