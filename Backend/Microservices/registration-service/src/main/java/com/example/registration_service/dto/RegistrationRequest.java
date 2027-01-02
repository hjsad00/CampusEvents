package com.example.registration_service.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

/**
 * DTO d'entrée pour créer une inscription.
 * Les champs utilisateur, statut, position et date sont déterminés par le serveur.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
@Schema(description = "Requête de création d'une inscription à un événement")
public class RegistrationRequest {

    @NotNull(message = "L'identifiant de l'événement est obligatoire")
    @Schema(description = "Identifiant de l'événement cible", example = "1", requiredMode = Schema.RequiredMode.REQUIRED)
    private Long eventId;

    public RegistrationRequest() {
    }

    public RegistrationRequest(Long eventId) {
        this.eventId = eventId;
    }

    public Long getEventId() {
        return eventId;
    }

    public void setEventId(Long eventId) {
        this.eventId = eventId;
    }
}
