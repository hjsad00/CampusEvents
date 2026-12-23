package com.example.club_service.model;

public class Club {
    private Long id;
    private String nom;
    private String description;
    private String responsable;

    public Club() {
    }

    public Club(Long id, String nom, String description, String responsable) {
        this.id = id;
        this.nom = nom;
        this.description = description;
        this.responsable = responsable;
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
}
