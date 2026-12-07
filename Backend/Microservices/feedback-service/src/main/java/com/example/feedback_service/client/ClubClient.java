package com.example.feedback_service.client;

import com.example.feedback_service.dto.ClubDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Client Feign pour communiquer avec club-service via Eureka.
 *
 * Note : club-service ne contient actuellement aucun contrôleur dans le dépôt (.gitkeep uniquement).
 * L'endpoint /api/clubs/{clubId} est préparé selon les conventions REST du projet (/api/<ressource>s/...)
 * et les appels sont protégés par gestion d'erreur dans FeedbackService.
 */
@FeignClient(name = "club-service")
public interface ClubClient {

    /**
     * Récupère les informations d'un club organisateur par son identifiant.
     *
     * @param clubId l'identifiant du club
     * @return les informations du club
     */
    @GetMapping("/api/clubs/{clubId}")
    ClubDTO getClubById(@PathVariable("clubId") Long clubId);
}
