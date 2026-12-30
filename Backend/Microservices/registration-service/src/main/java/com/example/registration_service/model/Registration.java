package com.example.registration_service.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

@Entity
@Table(name = "registrations")
public class Registration {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "L'identifiant de l'événement est obligatoire")
    private Long eventId;

    @NotBlank(message = "L'identifiant de l'utilisateur est obligatoire")
    private String userId;
    private String status; // CONFIRMED | WAITLISTED | CANCELLED
    private Integer position;
    private LocalDateTime registeredAt;

    public Registration() {
    }

    public Registration(Long id, Long eventId, String userId, String status, Integer position, LocalDateTime registeredAt) {
        this.id = id;
        this.eventId = eventId;
        this.userId = userId;
        this.status = status;
        this.position = position;
        this.registeredAt = registeredAt;
    }

    public void register() {
        if (this.status == null || this.status.isBlank()) {
            this.status = "CONFIRMED";
        }
        if (this.registeredAt == null) {
            this.registeredAt = LocalDateTime.now();
        }
    }

    public void cancel() {
        this.status = "CANCELLED";
    }

    public void promote() {
        this.status = "CONFIRMED";
        this.position = null;
    }

    public boolean isConfirmed() {
        return "CONFIRMED".equalsIgnoreCase(this.status);
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Integer getPosition() {
        return position;
    }

    public void setPosition(Integer position) {
        this.position = position;
    }

    public LocalDateTime getRegisteredAt() {
        return registeredAt;
    }

    public void setRegisteredAt(LocalDateTime registeredAt) {
        this.registeredAt = registeredAt;
    }
}
