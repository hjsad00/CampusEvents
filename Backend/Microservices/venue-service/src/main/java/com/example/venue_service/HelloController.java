package com.example.venue_service;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/venues")
@Tag(name = "Venue", description = "Gestion des lieux")
public class HelloController {

    @Operation(summary = "Vérifier la disponibilité du microservice Venue")
    @ApiResponse(responseCode = "200", description = "Service Venue opérationnel")
    @GetMapping("/hello")
    public String hello() {
        return "Hello from venue-service";
    }
}
