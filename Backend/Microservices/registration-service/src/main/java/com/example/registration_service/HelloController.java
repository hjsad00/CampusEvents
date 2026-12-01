package com.example.registration_service;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Registration", description = "Gestion des inscriptions et billets")
public class HelloController {
    @Operation(summary = "Vérifier la disponibilité du microservice Registration")
    @ApiResponse(responseCode = "200", description = "Service Registration opérationnel")
    @GetMapping("/api/registrations/hello")
    public String hello() {
        return "Hello from registration-service";
    }
}
