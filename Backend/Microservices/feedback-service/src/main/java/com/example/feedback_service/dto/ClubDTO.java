package com.example.feedback_service.dto;

import lombok.*;

/**
 * DTO représentant les informations d'un club organisateur reçues depuis club-service via OpenFeign.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClubDTO {

    private Long id;
    private String nom;
    private String description;
    private String responsable;
}
