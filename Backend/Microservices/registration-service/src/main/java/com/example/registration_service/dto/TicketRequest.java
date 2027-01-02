package com.example.registration_service.dto;

import com.example.registration_service.model.TicketStatus;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

/**
 * DTO d'entrée pour créer ou modifier un billet QR (admin / club_manager).
 */
@JsonIgnoreProperties(ignoreUnknown = true)
@Schema(description = "Requête de création ou de mise à jour d'un billet QR")
public class TicketRequest {

    @NotNull(message = "L'identifiant de l'inscription est obligatoire")
    @Schema(description = "Identifiant de l'inscription associée", example = "1", requiredMode = Schema.RequiredMode.REQUIRED)
    private Long registrationId;

    @Schema(description = "Charge utile QR personnalisée (optionnelle)")
    private String qrPayload;

    @Schema(description = "Statut du billet")
    private TicketStatus status;

    public TicketRequest() {
    }

    public Long getRegistrationId() {
        return registrationId;
    }

    public void setRegistrationId(Long registrationId) {
        this.registrationId = registrationId;
    }

    public String getQrPayload() {
        return qrPayload;
    }

    public void setQrPayload(String qrPayload) {
        this.qrPayload = qrPayload;
    }

    public TicketStatus getStatus() {
        return status;
    }

    public void setStatus(TicketStatus status) {
        this.status = status;
    }
}
