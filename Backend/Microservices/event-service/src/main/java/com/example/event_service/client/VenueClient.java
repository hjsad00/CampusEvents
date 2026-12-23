package com.example.event_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Client OpenFeign synchrone pour communiquer avec venue-service via Eureka.
 */
@FeignClient(name = "venue-service")
public interface VenueClient {

    @GetMapping("/api/venues/hello")
    String checkVenueAvailability();
}
