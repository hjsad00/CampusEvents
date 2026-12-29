package com.example.venue_service;

import com.example.venue_service.config.VenueProperties;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.context.config.annotation.RefreshScope;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RefreshScope
@RequestMapping("/api/venues")
@Tag(name = "Venue", description = "Gestion des lieux")
public class HelloController {

    private final VenueProperties venueProperties;

    @Value("${campusevents.venue.welcome:Hello from venue-service}")
    private String welcomeMessage;

    public HelloController(VenueProperties venueProperties) {
        this.venueProperties = venueProperties;
    }

    @Operation(summary = "Vérifier la disponibilité du microservice Venue")
    @ApiResponse(responseCode = "200", description = "Service Venue opérationnel")
    @GetMapping("/hello")
    public String hello() {
        return welcomeMessage;
    }

    @Operation(summary = "Afficher les propriétés centralisées rafraîchissables (Config Server)")
    @ApiResponse(responseCode = "200", description = "Configuration dynamique actuelle")
    @GetMapping("/config-info")
    public Map<String, Object> configInfo() {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("welcome", welcomeMessage);
        info.put("bookingHeader", venueProperties.getBookingHeader());
        info.put("defaultStatus", venueProperties.getDefaultStatus());
        info.put("autoApprove", venueProperties.isAutoApprove());
        return info;
    }
}
