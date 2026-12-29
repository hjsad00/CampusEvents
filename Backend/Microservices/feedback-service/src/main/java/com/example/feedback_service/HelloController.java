package com.example.feedback_service;

import com.example.feedback_service.config.FeedbackProperties;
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
@RequestMapping("/api/feedbacks")
@Tag(name = "Feedback", description = "Gestion des feedbacks et avis sur les événements")
public class HelloController {

    private final FeedbackProperties feedbackProperties;

    @Value("${campusevents.feedback.welcome:Hello from feedback-service}")
    private String welcomeMessage;

    public HelloController(FeedbackProperties feedbackProperties) {
        this.feedbackProperties = feedbackProperties;
    }

    @Operation(summary = "Vérifier la disponibilité du microservice Feedback")
    @ApiResponse(responseCode = "200", description = "Service Feedback opérationnel")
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
        info.put("banner", feedbackProperties.getBanner());
        info.put("moderationEnabled", feedbackProperties.isModerationEnabled());
        info.put("minRating", feedbackProperties.getMinRating());
        info.put("maxRating", feedbackProperties.getMaxRating());
        return info;
    }
}
