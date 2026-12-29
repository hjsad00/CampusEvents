package com.example.registration_service;

import com.example.registration_service.config.RegistrationNotificationProperties;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.context.config.annotation.RefreshScope;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RefreshScope
@Tag(name = "Registration", description = "Gestion des inscriptions et billets")
public class HelloController {

    private final RegistrationNotificationProperties notificationProperties;

    @Value("${campusevents.registration.welcome:Hello from registration-service}")
    private String welcomeMessage;

    public HelloController(RegistrationNotificationProperties notificationProperties) {
        this.notificationProperties = notificationProperties;
    }

    @Operation(summary = "Vérifier la disponibilité du microservice Registration")
    @ApiResponse(responseCode = "200", description = "Service Registration opérationnel")
    @GetMapping("/api/registrations/hello")
    public String hello() {
        return welcomeMessage;
    }

    @Operation(summary = "Afficher les propriétés centralisées rafraîchissables (Config Server)")
    @ApiResponse(responseCode = "200", description = "Configuration dynamique actuelle")
    @GetMapping("/api/registrations/config-info")
    public Map<String, Object> configInfo() {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("welcome", welcomeMessage);
        info.put("notificationHeader", notificationProperties.getHeader());
        info.put("notificationPrefix", notificationProperties.getPrefix());
        info.put("notificationEnabled", notificationProperties.isEnabled());
        return info;
    }
}
