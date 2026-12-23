package com.example.event_service.client;

import com.example.event_service.dto.ClubDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Client OpenFeign synchrone pour récupérer les informations d'un club depuis club-service via Eureka.
 */
@FeignClient(name = "club-service")
public interface ClubClient {

    @GetMapping("/api/clubs/{id}")
    ClubDTO getClubById(@PathVariable("id") Long id);
}
