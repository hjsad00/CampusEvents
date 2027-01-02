package com.example.registration_service.dto;

import com.example.registration_service.model.RegistrationStatus;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import io.swagger.v3.oas.annotations.media.Schema;

/**
 * DTO d'entrée pour la mise à jour administrative d'une inscription.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
@Schema(description = "Requête de modification d'une inscription (admin / club_manager)")
public class RegistrationUpdateRequest {

    @Schema(description = "Nouvel identifiant d'événement (optionnel)", example = "1")
    private Long eventId;

    @Schema(description = "Nouvel identifiant d'utilisateur (optionnel)", example = "elyes")
    private String userId;

    @Schema(description = "Nouveau statut de l'inscription")
    private RegistrationStatus status;

    @Schema(description = "Position en liste d'attente (optionnelle)")
    private Integer position;

    public RegistrationUpdateRequest() {
    }

    public Long getEventId() {
        return eventId;
    }

    public void setEventId(Long eventId) {
        this.eventId = eventId;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public RegistrationStatus getStatus() {
        return status;
    }

    public void setStatus(RegistrationStatus status) {
        this.status = status;
    }

    public Integer getPosition() {
        return position;
    }

    public void setPosition(Integer position) {
        this.position = position;
    }
}
