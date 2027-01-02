package com.example.registration_service.model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Entity
@Table(name = "tickets")
public class Ticket {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "registration_id", nullable = false)
    private Long registrationId;

    private String code;
    private String qrPayload;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "status", nullable = false, length = 32)
    private TicketStatus status;

    private LocalDateTime issuedAt;
    private LocalDateTime checkedInAt;
    private String checkedInBy;

    public Ticket() {
    }

    public Ticket(Long id, Long registrationId, String code, String qrPayload, TicketStatus status,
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
        return this.status == TicketStatus.VALID;
    }

    public void checkIn(String managerId) {
        this.status = TicketStatus.USED;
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
