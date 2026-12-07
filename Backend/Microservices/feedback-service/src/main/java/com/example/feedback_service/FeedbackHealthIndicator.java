package com.example.feedback_service;

import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.stereotype.Component;

/**
 * Indicateur de santé Actuator personnalisé pour feedback-service.
 */
@Component
public class FeedbackHealthIndicator implements HealthIndicator {

    @Override
    public Health health() {
        try {
            return Health.up()
                    .withDetail("feedback", "Service de gestion des feedbacks opérationnel")
                    .build();
        } catch (Exception e) {
            return Health.down()
                    .withDetail("feedback", "Service de gestion des feedbacks indisponible")
                    .withException(e)
                    .build();
        }
    }
}

