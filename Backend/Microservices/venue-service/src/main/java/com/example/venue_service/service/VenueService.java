package com.example.venue_service.service;

import com.example.venue_service.model.Building;
import com.example.venue_service.model.Venue;
import com.example.venue_service.model.VenueBooking;
import com.example.venue_service.repository.BuildingRepository;
import com.example.venue_service.repository.VenueBookingRepository;
import com.example.venue_service.repository.VenueRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class VenueService {

    private final BuildingRepository buildingRepository;
    private final VenueRepository venueRepository;
    private final VenueBookingRepository bookingRepository;

    public VenueService(BuildingRepository buildingRepository,
                        VenueRepository venueRepository,
                        VenueBookingRepository bookingRepository) {
        this.buildingRepository = buildingRepository;
        this.venueRepository = venueRepository;
        this.bookingRepository = bookingRepository;
    }

    @PostConstruct
    public void initData() {
        if (buildingRepository.count() == 0) {
            Building b1 = buildingRepository.save(new Building(null, "Bloc A - Principal", "Campus ESPRIT Ghazala", 4));
            Building b2 = buildingRepository.save(new Building(null, "Bloc I - Innovation", "Campus ESPRIT Ghazala", 3));

            Venue v1 = venueRepository.save(new Venue(null, "Amphi A", "AMPHI", 250, "ACTIVE", b1.getId()));
            venueRepository.save(new Venue(null, "Salle B12", "SALLE", 45, "ACTIVE", b1.getId()));
            venueRepository.save(new Venue(null, "Labo IA", "LABO", 30, "ACTIVE", b2.getId()));

            bookingRepository.save(new VenueBooking(
                    null, v1.getId(), 1L, 1L, "amine.ben.salah",
                    LocalDateTime.now().plusDays(5), LocalDateTime.now().plusDays(5).plusHours(4), "CONFIRMED"
            ));
        }
    }

    // --- Buildings CRUD ---
    public List<Building> findAllBuildings() {
        return buildingRepository.findAll();
    }

    public Optional<Building> findBuildingById(Long id) {
        return buildingRepository.findById(id);
    }

    public Building createBuilding(Building building) {
        building.setId(null);
        return buildingRepository.save(building);
    }

    public Optional<Building> updateBuilding(Long id, Building updated) {
        return buildingRepository.findById(id).map(existing -> {
            existing.setName(updated.getName());
            existing.setAddress(updated.getAddress());
            existing.setFloors(updated.getFloors());
            return buildingRepository.save(existing);
        });
    }

    public boolean deleteBuilding(Long id) {
        if (!buildingRepository.existsById(id)) return false;
        buildingRepository.deleteById(id);
        return true;
    }

    // --- Venues CRUD ---
    public List<Venue> findAllVenues() {
        return venueRepository.findAll();
    }

    public Optional<Venue> findVenueById(Long id) {
        return venueRepository.findById(id);
    }

    public Venue createVenue(Venue venue) {
        venue.setId(null);
        if (venue.getStatus() == null || venue.getStatus().isBlank()) {
            venue.setStatus("ACTIVE");
        }
        return venueRepository.save(venue);
    }

    public Optional<Venue> updateVenue(Long id, Venue updated) {
        return venueRepository.findById(id).map(existing -> {
            existing.setName(updated.getName());
            existing.setType(updated.getType());
            existing.setCapacity(updated.getCapacity());
            if (updated.getStatus() != null) existing.setStatus(updated.getStatus());
            existing.setBuildingId(updated.getBuildingId());
            return venueRepository.save(existing);
        });
    }

    public boolean deleteVenue(Long id) {
        if (!venueRepository.existsById(id)) return false;
        venueRepository.deleteById(id);
        return true;
    }

    // --- VenueBookings CRUD ---
    public List<VenueBooking> findAllBookings() {
        return bookingRepository.findAll();
    }

    public Optional<VenueBooking> findBookingById(Long id) {
        return bookingRepository.findById(id);
    }

    public VenueBooking createBooking(VenueBooking booking) {
        booking.setId(null);
        if (booking.getStatus() == null || booking.getStatus().isBlank()) {
            booking.setStatus("CONFIRMED");
        }
        return bookingRepository.save(booking);
    }

    public Optional<VenueBooking> updateBooking(Long id, VenueBooking updated) {
        return bookingRepository.findById(id).map(existing -> {
            existing.setVenueId(updated.getVenueId());
            existing.setEventId(updated.getEventId());
            existing.setClubId(updated.getClubId());
            existing.setRequestedBy(updated.getRequestedBy());
            existing.setStartDate(updated.getStartDate());
            existing.setEndDate(updated.getEndDate());
            if (updated.getStatus() != null) existing.setStatus(updated.getStatus());
            return bookingRepository.save(existing);
        });
    }

    public Optional<VenueBooking> releaseBooking(Long id) {
        return bookingRepository.findById(id).map(existing -> {
            existing.release();
            return bookingRepository.save(existing);
        });
    }

    public boolean deleteBooking(Long id) {
        if (!bookingRepository.existsById(id)) return false;
        bookingRepository.deleteById(id);
        return true;
    }
}
