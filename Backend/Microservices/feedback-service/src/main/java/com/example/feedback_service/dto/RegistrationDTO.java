package com.example.feedback_service.dto;

import lombok.*;

/**
 * DTO représentant les informations d'une inscription reçues depuis registration-service via OpenFeign.
 * Les champs correspondent aux données exposées par l'API de registration-service.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RegistrationDTO {

    private Long id;
    private Long eventId;
    private Long studentId;
    private String statut;
    private String dateInscription;
}
