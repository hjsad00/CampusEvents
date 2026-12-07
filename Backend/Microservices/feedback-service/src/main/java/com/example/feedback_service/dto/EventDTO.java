package com.example.feedback_service.dto;

import lombok.*;

/**
 * DTO représentant les informations d'un événement reçues depuis event-service via OpenFeign.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventDTO {

    private Long id;
    private String nom;
    private String description;
    private String date;
    private String lieu;
    private String statut;
    private Long clubId;
}
