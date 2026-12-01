package com.example.club_service;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/clubs")
@Tag(name = "Club", description = "Gestion des clubs")
public class HelloController {

    @Operation(summary = "Vérifier la disponibilité du microservice Club")
    @ApiResponse(responseCode = "200", description = "Service Club opérationnel")
    @GetMapping("/hello")
    public String hello() {
        return "Hello from club-service";
    }
}
