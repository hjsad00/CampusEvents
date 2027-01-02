package com.example.registration_service.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

@Entity
@Table(name = "tickets")
public class Ticket {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "L'identifiant de l'inscription est obligatoire")
    private Long registrationId;
    private String code;
    private String qrPayload;
    private String status; // VALID | USED | CANCELLED
    private LocalDateTime issuedAt;
    private LocalDateTime checkedInAt;
    private String checkedInBy;

    public Ticket() {
    }

    public Ticket(Long id, Long registrationId, String code, String qrPayload, String status,
                  LocalDateTime issuedAt, LocalDateTime checkedInAt, String checkedInBy) {
        this.id = id;
        this.registrationId = registrationId;
        this.code = code;
        this.qrPayload = qrPayload;
        this.status = status;
        this.issuedAt = issuedAt;
        this.checkedInAt = checkedInAt;
        this.checkedInBy = checkedInBy;
    }

    public boolean isValid() {
        return "VALID".equalsIgnoreCase(this.status);
    }

    public void checkIn(String managerId) {
        this.status = "USED";
        this.checkedInAt = LocalDateTime.now();
        this.checkedInBy = managerId;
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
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
