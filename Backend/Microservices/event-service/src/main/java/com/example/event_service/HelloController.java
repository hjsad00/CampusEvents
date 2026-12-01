package com.example.event_service;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/events")
@Tag(name = "Event", description = "Gestion des événements")
public class HelloController {

    @Operation(summary = "Vérifier la disponibilité du microservice Event")
    @ApiResponse(responseCode = "200", description = "Service Event opérationnel")
    @GetMapping("/hello")
    public String hello() {
        return "Hello from event-service";
    }
}
