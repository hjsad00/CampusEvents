package com.example.event_service.dto;

/**
 * Remote DTO mirroring Club from club-service.
 */
public record ClubDto(
        Long id,
        String name,
        String description,
        String category,
        String status,
        String ownerUserId
) {
}
