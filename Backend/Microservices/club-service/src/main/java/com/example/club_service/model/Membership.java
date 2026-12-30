package com.example.club_service.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.LocalDateTime;

@Entity
@Table(name = "memberships")
public class Membership {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "L'identifiant du club est obligatoire")
    @Positive(message = "L'identifiant du club doit être positif")
    private Long clubId;

    @NotBlank(message = "L'identifiant de l'utilisateur est obligatoire")
    private String userId;

    private String role; // MANAGER | MEMBER
    private LocalDateTime joinedAt;

    public Membership() {
    }

    public Membership(Long id, Long clubId, String userId, String role, LocalDateTime joinedAt) {
        this.id = id;
        this.clubId = clubId;
        this.userId = userId;
        this.role = role;
        this.joinedAt = joinedAt;
    }

    public boolean isManager() {
        return "MANAGER".equalsIgnoreCase(role);
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getClubId() {
        return clubId;
    }

    public void setClubId(Long clubId) {
        this.clubId = clubId;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public LocalDateTime getJoinedAt() {
        return joinedAt;
    }

    public void setJoinedAt(LocalDateTime joinedAt) {
        this.joinedAt = joinedAt;
    }
}
