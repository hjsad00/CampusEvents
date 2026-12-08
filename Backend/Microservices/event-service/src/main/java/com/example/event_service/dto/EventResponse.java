package com.example.event_service.dto;

import com.example.event_service.entity.Category;
import com.example.event_service.entity.Event;
import com.example.event_service.entity.EventStatus;

import java.time.LocalDateTime;

/**
 * Standard response DTO for Event CRUD endpoints.
 */
public record EventResponse(
        Long id,
        String title,
        String description,
        LocalDateTime startDate,
        LocalDateTime endDate,
        Long clubId,
        Long venueId,
        Long venueBookingId,
        Integer maxParticipants,
        EventStatus status,
        String createdBy,
        Category category
) {
    public static EventResponse from(Event event) {
        return new EventResponse(
                event.getId(),
                event.getTitle(),
                event.getDescription(),
                event.getStartDate(),
                event.getEndDate(),
                event.getClubId(),
                event.getVenueId(),
                event.getVenueBookingId(),
                event.getMaxParticipants(),
                event.getStatus(),
                event.getCreatedBy(),
                event.getCategory()
        );
    }
}
