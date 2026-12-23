package com.example.venue_service.repository;

import com.example.venue_service.model.Venue;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface VenueRepository extends JpaRepository<Venue, Long> {
    List<Venue> findByBuildingId(Long buildingId);
}
