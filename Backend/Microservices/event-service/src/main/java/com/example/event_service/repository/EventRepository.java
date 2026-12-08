package com.example.event_service.repository;

import com.example.event_service.entity.Event;
import com.example.event_service.entity.EventStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface EventRepository extends JpaRepository<Event, Long> {

    @Query("""
            SELECT e FROM Event e
            WHERE (:clubId IS NULL OR e.clubId = :clubId)
              AND (:venueId IS NULL OR e.venueId = :venueId)
              AND (:categoryId IS NULL OR e.category.id = :categoryId)
              AND (:status IS NULL OR e.status = :status)
            """)
    List<Event> findByFilters(
            @Param("clubId") Long clubId,
            @Param("venueId") Long venueId,
            @Param("categoryId") Long categoryId,
            @Param("status") EventStatus status
    );

    @Query("""
            SELECT COUNT(e) > 0 FROM Event e
            WHERE e.venueId = :venueId
              AND e.status <> com.example.event_service.entity.EventStatus.CANCELLED
              AND (:excludeId IS NULL OR e.id <> :excludeId)
              AND e.startDate < :endDate
              AND e.endDate > :startDate
            """)
    boolean existsOverlappingEvent(
            @Param("venueId") Long venueId,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            @Param("excludeId") Long excludeId
    );
}
