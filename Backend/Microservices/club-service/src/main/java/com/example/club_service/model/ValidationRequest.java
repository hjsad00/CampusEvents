package com.example.club_service.model;

import jakarta.persistence.*;

@Entity
@Table(name = "validation_requests")
public class ValidationRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long clubId;
    private String submittedBy;
    private String decision; // PENDING | APPROVED | REJECTED
    private String decidedBy;
    private String comment;

    public ValidationRequest() {
    }

    public ValidationRequest(Long id, Long clubId, String submittedBy, String decision, String decidedBy, String comment) {
        this.id = id;
        this.clubId = clubId;
        this.submittedBy = submittedBy;
        this.decision = decision;
        this.decidedBy = decidedBy;
        this.comment = comment;
    }

    public void approve(String adminId) {
        this.decision = "APPROVED";
        this.decidedBy = adminId;
    }

    public void reject(String adminId, String comment) {
        this.decision = "REJECTED";
        this.decidedBy = adminId;
        this.comment = comment;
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

    public String getSubmittedBy() {
        return submittedBy;
    }

    public void setSubmittedBy(String submittedBy) {
        this.submittedBy = submittedBy;
    }

    public String getDecision() {
        return decision;
    }

    public void setDecision(String decision) {
        this.decision = decision;
    }

    public String getDecidedBy() {
        return decidedBy;
    }

    public void setDecidedBy(String decidedBy) {
        this.decidedBy = decidedBy;
    }

    public String getComment() {
        return comment;
    }

    public void setComment(String comment) {
        this.comment = comment;
    }
}
