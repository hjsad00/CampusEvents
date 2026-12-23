package com.example.event_service.service;

import com.example.event_service.model.Event;
import com.example.event_service.producer.EventProducer;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class EventService {

    private final Map<Long, Event> events = new ConcurrentHashMap<>();
    private final AtomicLong idGenerator = new AtomicLong(0);
    private final EventProducer eventProducer;

    public EventService(EventProducer eventProducer) {
        this.eventProducer = eventProducer;
    }

    @PostConstruct
    public void initData() {
        events.put(1L, new Event(1L, "Hackathon Campus",
                "Compétition de développement 24h", "2026-11-20", "Amphi A", "OUVERT", 1L));
        events.put(2L, new Event(2L, "Forum Entreprises",
                "Rencontre étudiants et recruteurs", "2026-12-05", "Hall Principal", "OUVERT", 2L));
        idGenerator.set(2L);
    }

    public List<Event> findAll() {
        return new ArrayList<>(events.values());
    }

    public Optional<Event> findById(Long id) {
        return Optional.ofNullable(events.get(id));
    }

    public Event create(Event event) {
        long id = idGenerator.incrementAndGet();
        event.setId(id);
        if (event.getStatut() == null || event.getStatut().isBlank()) {
            event.setStatut("OUVERT");
        }
        events.put(id, event);

        String message = "Nouvel événement disponible : " + event.getNom();
        eventProducer.envoyerNotification(message);

        return event;
    }
}
