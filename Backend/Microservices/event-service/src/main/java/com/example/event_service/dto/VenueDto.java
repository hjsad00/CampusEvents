package com.example.event_service.dto;

/**
 * Remote DTO mirroring Venue from venue-service.
 */
public record VenueDto(
        Long id,
        String name,
        String type,
        Integer capacity,
        String status
) {
}
