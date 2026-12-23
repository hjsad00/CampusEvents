package com.example.event_service.service;

import com.example.event_service.client.ClubClient;
import com.example.event_service.client.VenueClient;
import com.example.event_service.dto.ClubDTO;
import com.example.event_service.model.Category;
import com.example.event_service.model.Event;
import com.example.event_service.producer.EventProducer;
import com.example.event_service.repository.CategoryRepository;
import com.example.event_service.repository.EventRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class EventService {

    private static final Logger log = LoggerFactory.getLogger(EventService.class);

    private final EventRepository eventRepository;
    private final CategoryRepository categoryRepository;
    private final EventProducer eventProducer;
    private final ClubClient clubClient;
    private final VenueClient venueClient;

    public EventService(EventRepository eventRepository,
                        CategoryRepository categoryRepository,
                        EventProducer eventProducer,
                        ClubClient clubClient,
                        VenueClient venueClient) {
        this.eventRepository = eventRepository;
        this.categoryRepository = categoryRepository;
        this.eventProducer = eventProducer;
        this.clubClient = clubClient;
        this.venueClient = venueClient;
    }

    @PostConstruct
    public void initData() {
        if (categoryRepository.count() == 0) {
            Category c1 = categoryRepository.save(new Category(null, "Hackathon & Tech"));
            Category c2 = categoryRepository.save(new Category(null, "Forum & Carrière"));

            if (eventRepository.count() == 0) {
                eventRepository.save(new Event(null, "Hackathon Campus",
                        "Compétition de développement 24h", "2026-11-20", "Amphi A", "OUVERT",
                        1L, 1L, 200, c1.getId()));
                eventRepository.save(new Event(null, "Forum Entreprises",
                        "Rencontre étudiants et recruteurs", "2026-12-05", "Hall Principal", "OUVERT",
                        2L, 2L, 300, c2.getId()));
            }
        }
    }

    // --- Events CRUD ---
    public List<Event> findAll() {
        return eventRepository.findAll();
    }

    public Optional<Event> findById(Long id) {
        return eventRepository.findById(id);
    }

    public Event create(Event event) {
        // Vérification synchrone optionnelle (dégradation gracieuse si club-service / venue-service ne sont pas démarrés)
        if (event.getClubId() != null) {
            try {
                ClubDTO club = clubClient.getClubById(event.getClubId());
                log.info("Club organisateur vérifié via OpenFeign : {} (id={})", club.getNom(), club.getId());
            } catch (Exception e) {
                log.warn("club-service indisponible lors de la création de l'événement : {}", e.getMessage());
            }
        }
        try {
            String venueStatus = venueClient.checkVenueAvailability();
            log.info("Réponse venue-service via OpenFeign : {}", venueStatus);
        } catch (Exception e) {
            log.warn("venue-service indisponible lors de la création de l'événement : {}", e.getMessage());
        }

        event.setId(null);
        if (event.getStatut() == null || event.getStatut().isBlank()) {
            event.setStatut("OUVERT");
        }
        Event saved = eventRepository.save(event);

        String message = "Nouvel événement disponible : " + saved.getNom();
        eventProducer.envoyerNotification(message);

        return saved;
    }

    public Optional<Event> update(Long id, Event updated) {
        return eventRepository.findById(id).map(existing -> {
            existing.setNom(updated.getNom());
            existing.setDescription(updated.getDescription());
            existing.setDate(updated.getDate());
            existing.setLieu(updated.getLieu());
            if (updated.getStatut() != null) existing.setStatut(updated.getStatut());
            existing.setClubId(updated.getClubId());
            existing.setVenueId(updated.getVenueId());
            existing.setMaxParticipants(updated.getMaxParticipants());
            existing.setCategoryId(updated.getCategoryId());
            return eventRepository.save(existing);
        });
    }

    public Optional<Event> publishEvent(Long id) {
        return eventRepository.findById(id).map(e -> {
            e.publish();
            return eventRepository.save(e);
        });
    }

    public Optional<Event> cancelEvent(Long id) {
        return eventRepository.findById(id).map(e -> {
            e.cancel();
            return eventRepository.save(e);
        });
    }

    public boolean delete(Long id) {
        if (!eventRepository.existsById(id)) return false;
        eventRepository.deleteById(id);
        return true;
    }

    public ClubDTO getClubDetails(Long clubId) {
        log.info("Appel OpenFeign synchrone vers club-service pour le club {}", clubId);
        return clubClient.getClubById(clubId);
    }

    public String checkVenueService() {
        log.info("Appel OpenFeign synchrone vers venue-service");
        return venueClient.checkVenueAvailability();
    }

    // --- Categories CRUD ---
    public List<Category> findAllCategories() {
        return categoryRepository.findAll();
    }

    public Optional<Category> findCategoryById(Long id) {
        return categoryRepository.findById(id);
    }

    public Category createCategory(Category category) {
        category.setId(null);
        return categoryRepository.save(category);
    }

    public Optional<Category> updateCategory(Long id, Category updated) {
        return categoryRepository.findById(id).map(existing -> {
            existing.setLabel(updated.getLabel());
            return categoryRepository.save(existing);
        });
    }

    public boolean deleteCategory(Long id) {
        if (!categoryRepository.existsById(id)) return false;
        categoryRepository.deleteById(id);
        return true;
    }
}
