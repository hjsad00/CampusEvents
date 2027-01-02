package com.example.registration_service.dto;

import com.example.registration_service.model.Ticket;
import com.example.registration_service.model.TicketStatus;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

/**
 * DTO de réponse pour un billet QR, compatible avec Angular.
 */
@Schema(description = "Représentation d'un billet QR retournée par l'API")
public class TicketResponse {

    private Long id;
    private Long registrationId;
    private String code;
    private String qrPayload;
    private TicketStatus status;
    private LocalDateTime issuedAt;
    private LocalDateTime checkedInAt;
    private String checkedInBy;

    public TicketResponse() {
    }

    public static TicketResponse from(Ticket ticket) {
        TicketResponse response = new TicketResponse();
        response.setId(ticket.getId());
        response.setRegistrationId(ticket.getRegistrationId());
        response.setCode(ticket.getCode());
        response.setQrPayload(ticket.getQrPayload());
        response.setStatus(ticket.getStatus());
        response.setIssuedAt(ticket.getIssuedAt());
        response.setCheckedInAt(ticket.getCheckedInAt());
        response.setCheckedInBy(ticket.getCheckedInBy());
        return response;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getRegistrationId() {
        return registrationId;
    }

    public void setRegistrationId(Long registrationId) {
        this.registrationId = registrationId;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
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

    public LocalDateTime getIssuedAt() {
        return issuedAt;
    }

    public void setIssuedAt(LocalDateTime issuedAt) {
        this.issuedAt = issuedAt;
    }

    public LocalDateTime getCheckedInAt() {
        return checkedInAt;
    }

    public void setCheckedInAt(LocalDateTime checkedInAt) {
        this.checkedInAt = checkedInAt;
    }

    public String getCheckedInBy() {
        return checkedInBy;
    }

    public void setCheckedInBy(String checkedInBy) {
        this.checkedInBy = checkedInBy;
    }
}
