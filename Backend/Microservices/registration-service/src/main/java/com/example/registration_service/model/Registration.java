package com.example.registration_service.model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "registrations",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_registrations_active_key",
                columnNames = "active_key"
        )
)
public class Registration {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_id", nullable = false)
    private Long eventId;

    @Column(name = "user_id", nullable = false)
    private String userId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "status", nullable = false, length = 32)
    private RegistrationStatus status;

    private Integer position;

    @Column(name = "registered_at", nullable = false)
    private LocalDateTime registeredAt;

    /**
     * Clé d'unicité renseignée uniquement pour les inscriptions actives (CONFIRMED ou WAITLISTED).
     * Null lorsque status == CANCELLED afin d'autoriser une réinscription après annulation tout en
     * protégeant les doublons actifs au niveau de la base de données.
     */
    @Column(name = "active_key", length = 160)
    private String activeKey;

    public Registration() {
    }

    public Registration(Long id, Long eventId, String userId, RegistrationStatus status,
                        Integer position, LocalDateTime registeredAt) {
        this.id = id;
        this.eventId = eventId;
        this.userId = userId;
        this.status = status;
        this.position = position;
        this.registeredAt = registeredAt;
        syncActiveKey();
    }

    @PrePersist
    @PreUpdate
    public void syncActiveKey() {
        if (this.status == RegistrationStatus.CANCELLED) {
            this.activeKey = null;
        } else if (this.eventId != null && this.userId != null) {
            this.activeKey = this.eventId + ":" + this.userId;
        }
    }

    public void confirm(LocalDateTime serverTimestamp) {
        this.status = RegistrationStatus.CONFIRMED;
        this.position = null;
        if (this.registeredAt == null) {
            this.registeredAt = serverTimestamp;
        }
        syncActiveKey();
    }

    public void waitlist(int position, LocalDateTime serverTimestamp) {
        this.status = RegistrationStatus.WAITLISTED;
        this.position = position;
        if (this.registeredAt == null) {
            this.registeredAt = serverTimestamp;
        }
        syncActiveKey();
    }

    public void cancel() {
        this.status = RegistrationStatus.CANCELLED;
        this.position = null;
        this.activeKey = null;
    }

    public void promote() {
        this.status = RegistrationStatus.CONFIRMED;
        this.position = null;
        syncActiveKey();
    }

    public boolean isConfirmed() {
        return this.status == RegistrationStatus.CONFIRMED;
    }

    public boolean isWaitlisted() {
        return this.status == RegistrationStatus.WAITLISTED;
    }

    public boolean isCancelled() {
        return this.status == RegistrationStatus.CANCELLED;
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
        syncActiveKey();
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
        syncActiveKey();
    }

    public RegistrationStatus getStatus() {
        return status;
    }

    public void setStatus(RegistrationStatus status) {
        this.status = status;
        syncActiveKey();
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

    public String getActiveKey() {
        return activeKey;
    }
}
