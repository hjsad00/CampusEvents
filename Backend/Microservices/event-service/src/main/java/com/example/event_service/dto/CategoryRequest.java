package com.example.event_service.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Request payload for creating or updating an event category.
 */
public record CategoryRequest(
        @NotBlank(message = "Le libellé de la catégorie est obligatoire.")
        String label
) {
}
