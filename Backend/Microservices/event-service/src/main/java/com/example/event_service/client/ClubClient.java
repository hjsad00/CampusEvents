package com.example.event_service.client;

import com.example.event_service.dto.ClubDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Synchronous OpenFeign client for club-service discovered via Eureka.
 */
@FeignClient(name = "club-service")
public interface ClubClient {

    @GetMapping("/api/clubs/{id}")
    ClubDto findById(@PathVariable("id") Long id);
}
