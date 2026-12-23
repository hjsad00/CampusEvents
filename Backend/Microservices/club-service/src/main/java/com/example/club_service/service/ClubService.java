package com.example.club_service.service;

import com.example.club_service.model.Club;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class ClubService {

    private final Map<Long, Club> clubs = new ConcurrentHashMap<>();
    private final AtomicLong idGenerator = new AtomicLong(0);

    @PostConstruct
    public void initData() {
        create(new Club(null, "Club Informatique",
                "Club dédié au développement logiciel, IA et hackathons", "Amine Ben Salah"));
        create(new Club(null, "Club Robotique",
                "Conception de robots et compétitions nationales", "Salma Trabelsi"));
    }

    public List<Club> findAll() {
        return new ArrayList<>(clubs.values());
    }

    public Optional<Club> findById(Long id) {
        return Optional.ofNullable(clubs.get(id));
    }

    public Club create(Club club) {
        long id = idGenerator.incrementAndGet();
        club.setId(id);
        clubs.put(id, club);
        return club;
    }
}
