package com.example.event_service;

import com.example.event_service.config.EventProperties;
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
@RequestMapping("/api/events")
@Tag(name = "Event", description = "Gestion des événements")
public class HelloController {

    private final EventProperties eventProperties;

    @Value("${campusevents.event.welcome:Hello from event-service}")
    private String welcomeMessage;

    public HelloController(EventProperties eventProperties) {
        this.eventProperties = eventProperties;
    }

    @Operation(summary = "Vérifier la disponibilité du microservice Event")
    @ApiResponse(responseCode = "200", description = "Service Event opérationnel")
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
        info.put("banner", eventProperties.getBanner());
        info.put("defaultCapacity", eventProperties.getDefaultCapacity());
        info.put("registrationOpen", eventProperties.isRegistrationOpen());
        return info;
    }
}
