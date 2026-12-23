package com.example.venue_service.repository;

import com.example.venue_service.model.VenueBooking;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface VenueBookingRepository extends JpaRepository<VenueBooking, Long> {
    List<VenueBooking> findByVenueId(Long venueId);
    List<VenueBooking> findByEventId(Long eventId);
}
