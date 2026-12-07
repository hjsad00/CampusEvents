package com.example.feedback_service.client;

import com.example.feedback_service.dto.EventDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Client Feign pour communiquer avec event-service via Eureka.
 *
 * Note : event-service ne contient actuellement aucun contrôleur dans le dépôt (.gitkeep uniquement).
 * L'endpoint /api/events/{eventId} est préparé selon les conventions REST du projet (/api/<ressource>s/...)
 * et les appels sont protégés par gestion d'erreur dans FeedbackService.
 */
@FeignClient(name = "event-service")
public interface EventClient {

    /**
     * Vérifie l'existence d'un événement et récupère ses informations.
     *
     * @param eventId l'identifiant de l'événement
     * @return les informations de l'événement
     */
    @GetMapping("/api/events/{eventId}")
    EventDTO getEventById(@PathVariable("eventId") Long eventId);
}
