package com.example.event_service.client;

import com.example.event_service.dto.VenueDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Synchronous OpenFeign client for venue-service discovered via Eureka.
 */
@FeignClient(name = "venue-service")
public interface VenueClient {

    @GetMapping("/api/venues/{id}")
    VenueDto findById(@PathVariable("id") Long id);
}
