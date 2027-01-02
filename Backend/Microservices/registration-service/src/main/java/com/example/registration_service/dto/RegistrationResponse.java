package com.example.registration_service.dto;

import com.example.registration_service.model.Registration;
import com.example.registration_service.model.RegistrationStatus;
import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

/**
 * DTO de réponse pour une inscription, compatible avec Angular et enrichi optionnellement avec l'événement.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "Représentation d'une inscription retournée par l'API")
public class RegistrationResponse {

    public static final String MASKED_USER_ID = "***";

    private Long id;
    private Long eventId;
    private String userId;
    private RegistrationStatus status;
    private Integer position;
    private LocalDateTime registeredAt;
    private EventDTO event;

    public RegistrationResponse() {
    }

    public static RegistrationResponse from(Registration registration, EventDTO event) {
        RegistrationResponse response = new RegistrationResponse();
        response.setId(registration.getId());
        response.setEventId(registration.getEventId());
        response.setUserId(registration.getUserId());
        response.setStatus(registration.getStatus());
        response.setPosition(registration.getPosition());
        response.setRegisteredAt(registration.getRegisteredAt());
        response.setEvent(event);
        return response;
    }

    public static RegistrationResponse from(Registration registration) {
        return from(registration, null);
    }

    public static RegistrationResponse maskedForStudent(Registration registration, String currentUserId) {
        RegistrationResponse response = from(registration);
        if (currentUserId != null && !currentUserId.equals(registration.getUserId())) {
            response.setUserId(MASKED_USER_ID);
        }
        return response;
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

    public RegistrationStatus getStatus() {
        return status;
    }

    public void setStatus(RegistrationStatus status) {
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

    public EventDTO getEvent() {
        return event;
    }

    public void setEvent(EventDTO event) {
        this.event = event;
    }
}
