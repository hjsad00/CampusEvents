package com.example.club_service.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;

@Entity
@Table(name = "clubs")
public class Club {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Le nom du club est obligatoire")
    private String nom;

    @NotBlank(message = "La description du club est obligatoire")
    private String description;

    @NotBlank(message = "Le responsable du club est obligatoire")
    private String responsable;

    private String category; // SPORT | CULTURE | TECH
    private String status;   // PENDING | ACTIVE | SUSPENDED
    private String ownerUserId;

    public Club() {
    }

    public Club(Long id, String nom, String description, String responsable) {
        this.id = id;
        this.nom = nom;
        this.description = description;
        this.responsable = responsable;
        this.category = "TECH";
        this.status = "ACTIVE";
    }

    public Club(Long id, String nom, String description, String responsable,
                String category, String status, String ownerUserId) {
        this.id = id;
        this.nom = nom;
        this.description = description;
        this.responsable = responsable;
        this.category = category;
        this.status = status;
        this.ownerUserId = ownerUserId;
    }

    public void validate() {
        this.status = "ACTIVE";
    }

    public void suspend() {
        this.status = "SUSPENDED";
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getResponsable() {
        return responsable;
    }

    public void setResponsable(String responsable) {
        this.responsable = responsable;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getOwnerUserId() {
        return ownerUserId;
    }

    public void setOwnerUserId(String ownerUserId) {
        this.ownerUserId = ownerUserId;
    }
}
