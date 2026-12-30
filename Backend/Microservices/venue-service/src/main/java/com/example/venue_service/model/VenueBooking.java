package com.example.venue_service.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

@Entity
@Table(name = "venue_bookings")
public class VenueBooking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "L'identifiant de la salle est obligatoire")
    private Long venueId;

    private Long eventId;
    private Long clubId;

    @NotBlank(message = "Le demandeur est obligatoire")
    private String requestedBy;

    @NotNull(message = "La date de début est obligatoire")
    private LocalDateTime startDate;

    @NotNull(message = "La date de fin est obligatoire")
    private LocalDateTime endDate;

    private String status; // CONFIRMED | RELEASED

    public VenueBooking() {
    }

    public VenueBooking(Long id, Long venueId, Long eventId, Long clubId, String requestedBy,
                        LocalDateTime startDate, LocalDateTime endDate, String status) {
        this.id = id;
        this.venueId = venueId;
        this.eventId = eventId;
        this.clubId = clubId;
        this.requestedBy = requestedBy;
        this.startDate = startDate;
        this.endDate = endDate;
        this.status = status;
    }

    public void release() {
        this.status = "RELEASED";
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getVenueId() {
        return venueId;
    }

    public void setVenueId(Long venueId) {
        this.venueId = venueId;
    }

    public Long getEventId() {
        return eventId;
    }

    public void setEventId(Long eventId) {
        this.eventId = eventId;
    }

    public Long getClubId() {
        return clubId;
    }

    public void setClubId(Long clubId) {
        this.clubId = clubId;
    }

    public String getRequestedBy() {
        return requestedBy;
    }

    public void setRequestedBy(String requestedBy) {
        this.requestedBy = requestedBy;
    }

    public LocalDateTime getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDateTime startDate) {
        this.startDate = startDate;
    }

    public LocalDateTime getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDateTime endDate) {
        this.endDate = endDate;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
