package com.example.event_service.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

@Entity
@Table(name = "events")
public class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Le nom de l'événement est obligatoire")
    private String nom;

    @NotBlank(message = "La description est obligatoire")
    private String description;

    @NotBlank(message = "La date est obligatoire")
    private String date;

    @NotBlank(message = "Le lieu est obligatoire")
    private String lieu;

    private String statut; // OUVERT | PUBLISHED | CANCELLED
    private Long clubId;
    private Long venueId;

    @Min(value = 1, message = "Le nombre maximum de participants doit être au moins 1")
    private Integer maxParticipants;

    private Long categoryId;

    public Event() {
    }

    public Event(Long id, String nom, String description, String date, String lieu, String statut, Long clubId) {
        this.id = id;
        this.nom = nom;
        this.description = description;
        this.date = date;
        this.lieu = lieu;
        this.statut = statut;
        this.clubId = clubId;
    }

    public Event(Long id, String nom, String description, String date, String lieu, String statut,
                 Long clubId, Long venueId, Integer maxParticipants, Long categoryId) {
        this.id = id;
        this.nom = nom;
        this.description = description;
        this.date = date;
        this.lieu = lieu;
        this.statut = statut;
        this.clubId = clubId;
        this.venueId = venueId;
        this.maxParticipants = maxParticipants;
        this.categoryId = categoryId;
    }

    public void publish() {
        this.statut = "PUBLISHED";
    }

    public void cancel() {
        this.statut = "CANCELLED";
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

    public String getDate() {
        return date;
    }

    public void setDate(String date) {
        this.date = date;
    }

    public String getLieu() {
        return lieu;
    }

    public void setLieu(String lieu) {
        this.lieu = lieu;
    }

    public String getStatut() {
        return statut;
    }

    public void setStatut(String statut) {
        this.statut = statut;
    }

    public Long getClubId() {
        return clubId;
    }

    public void setClubId(Long clubId) {
        this.clubId = clubId;
    }

    public Long getVenueId() {
        return venueId;
    }

    public void setVenueId(Long venueId) {
        this.venueId = venueId;
    }

    public Integer getMaxParticipants() {
        return maxParticipants;
    }

    public void setMaxParticipants(Integer maxParticipants) {
        this.maxParticipants = maxParticipants;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(Long categoryId) {
        this.categoryId = categoryId;
    }
}
