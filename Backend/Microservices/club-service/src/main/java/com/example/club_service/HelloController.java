package com.example.club_service;

import com.example.club_service.config.ClubProperties;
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
@RequestMapping("/api/clubs")
@Tag(name = "Club", description = "Gestion des clubs")
public class HelloController {

    private final ClubProperties clubProperties;

    @Value("${campusevents.club.welcome:Hello from club-service}")
    private String welcomeMessage;

    public HelloController(ClubProperties clubProperties) {
        this.clubProperties = clubProperties;
    }

    @Operation(summary = "Vérifier la disponibilité du microservice Club")
    @ApiResponse(responseCode = "200", description = "Service Club opérationnel")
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
        info.put("banner", clubProperties.getBanner());
        info.put("defaultCategory", clubProperties.getDefaultCategory());
        info.put("defaultStatus", clubProperties.getDefaultStatus());
        return info;
    }
}
