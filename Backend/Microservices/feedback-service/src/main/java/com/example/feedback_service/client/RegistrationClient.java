package com.example.feedback_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Client Feign pour communiquer avec registration-service via Eureka (port 8084).
 *
 * Après inspection de registration-service, le seul endpoint actuellement exposé est :
 * GET /api/registrations/hello (dans HelloController.java).
 * Lorsque l'endpoint de vérification d'inscription sera ajouté dans registration-service,
 * il suffira d'ajouter ici la méthode correspondante.
 */
@FeignClient(name = "registration-service")
public interface RegistrationClient {

    /**
     * Vérifie la disponibilité de registration-service via son endpoint existant.
     *
     * @return message de réponse de registration-service
     */
    @GetMapping("/api/registrations/hello")
    String hello();
}
