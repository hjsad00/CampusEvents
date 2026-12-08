package com.example.event_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.time.LocalDateTime;

/**
 * Request payload for creating or updating an event.
 */
public record EventRequest(
        @NotBlank(message = "Le titre est obligatoire.")
        String title,
        String description,
        @NotNull(message = "La date de début est obligatoire.")
        LocalDateTime startDate,
        @NotNull(message = "La date de fin est obligatoire.")
        LocalDateTime endDate,
        @NotNull(message = "L'identifiant du club est obligatoire.")
        Long clubId,
        @NotNull(message = "L'identifiant du lieu est obligatoire.")
        Long venueId,
        Long venueBookingId,
        @NotNull(message = "Le nombre maximal de participants est obligatoire.")
        @Positive(message = "Le nombre maximal de participants doit être positif.")
        Integer maxParticipants,
        @NotNull(message = "La catégorie est obligatoire.")
        Long categoryId,
        String createdBy
) {
}
