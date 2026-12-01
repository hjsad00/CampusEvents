package com.example.event_service;

import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.stereotype.Component;

@Component
public class EventHealthIndicator implements HealthIndicator {

    @Override
    public Health health() {
        try {
            return Health.up()
                    .withDetail("event", "Service de gestion des événements opérationnel")
                    .build();
        } catch (Exception e) {
            return Health.down()
                    .withDetail("event", "Service de gestion des événements indisponible")
                    .withException(e)
                    .build();
        }
    }
}
