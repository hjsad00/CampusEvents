package com.example.venue_service;

import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.stereotype.Component;

@Component
public class VenueHealthIndicator implements HealthIndicator {

    @Override
    public Health health() {
        try {
            return Health.up()
                    .withDetail("venue", "Service de gestion des lieux opérationnel")
                    .build();
        } catch (Exception e) {
            return Health.down()
                    .withDetail("venue", "Service de gestion des lieux indisponible")
                    .withException(e)
                    .build();
        }
    }
}
