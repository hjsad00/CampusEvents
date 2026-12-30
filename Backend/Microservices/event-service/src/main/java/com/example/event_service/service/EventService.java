package com.example.event_service.service;

import com.example.event_service.client.ClubClient;
import com.example.event_service.client.VenueClient;
import com.example.event_service.dto.ClubDTO;
import com.example.event_service.model.Category;
import com.example.event_service.model.Event;
import com.example.event_service.producer.EventProducer;
import com.example.event_service.repository.CategoryRepository;
import com.example.event_service.repository.EventRepository;
import feign.FeignException;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;
import java.util.function.Supplier;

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
        if (event.getClubId() != null) {
            ClubDTO club = executeFeignCall(
                    "club-service",
                    "Club introuvable dans club-service : " + event.getClubId(),
                    () -> clubClient.getClubById(event.getClubId())
            );
            log.info("Club organisateur vérifié via OpenFeign (200) : {} (id={})", club.getNom(), club.getId());
        }
        String venueStatus = executeFeignCall(
                "venue-service",
                "Endpoint venue-service introuvable",
                venueClient::checkVenueAvailability
        );
        log.info("Réponse venue-service via OpenFeign (200) : {}", venueStatus);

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
        return executeFeignCall(
                "club-service",
                "Club introuvable dans club-service : " + clubId,
                () -> clubClient.getClubById(clubId)
        );
    }

    public String checkVenueService() {
        log.info("Appel OpenFeign synchrone vers venue-service");
        return executeFeignCall(
                "venue-service",
                "Endpoint venue-service introuvable",
                venueClient::checkVenueAvailability
        );
    }

    private <T> T executeFeignCall(String serviceName, String notFoundMessage, Supplier<T> feignCall) {
        try {
            return feignCall.get();
        } catch (FeignException.NotFound ex) {
            log.warn("{} a renvoyé 404 : {}", serviceName, ex.getMessage());
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, notFoundMessage, ex);
        } catch (FeignException ex) {
            if (ex.status() == HttpStatus.UNAUTHORIZED.value() || ex.status() == HttpStatus.FORBIDDEN.value()) {
                HttpStatus authStatus = HttpStatus.valueOf(ex.status());
                log.warn("{} a refusé l'accès ({}) : {}", serviceName, ex.status(), ex.getMessage());
                throw new ResponseStatusException(authStatus, serviceName + " a refusé la requête", ex);
            }
            log.error("{} indisponible (status={}) : {}", serviceName, ex.status(), ex.getMessage());
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, serviceName + " indisponible", ex);
        }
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
