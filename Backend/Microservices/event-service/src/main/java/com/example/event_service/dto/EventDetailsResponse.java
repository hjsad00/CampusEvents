package com.example.event_service.dto;

import com.example.event_service.entity.Category;
import com.example.event_service.entity.Event;
import com.example.event_service.entity.EventStatus;

import java.time.LocalDateTime;

/**
 * Enriched event response combining local event data with remote Club and Venue details.
 */
public record EventDetailsResponse(
        Long id,
        String title,
        String description,
        LocalDateTime startDate,
        LocalDateTime endDate,
        Long venueBookingId,
        Integer maxParticipants,
        EventStatus status,
        String createdBy,
        Category category,
        ClubDto club,
        VenueDto venue
) {
    public static EventDetailsResponse from(Event event, ClubDto club, VenueDto venue) {
        return new EventDetailsResponse(
                event.getId(),
                event.getTitle(),
                event.getDescription(),
                event.getStartDate(),
                event.getEndDate(),
                event.getVenueBookingId(),
                event.getMaxParticipants(),
                event.getStatus(),
                event.getCreatedBy(),
                event.getCategory(),
                club,
                venue
        );
    }
}
