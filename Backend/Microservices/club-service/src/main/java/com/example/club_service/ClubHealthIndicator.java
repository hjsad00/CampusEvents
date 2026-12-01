package com.example.club_service;

import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.stereotype.Component;

@Component
public class ClubHealthIndicator implements HealthIndicator {

    @Override
    public Health health() {
        try {
            return Health.up()
                    .withDetail("club", "Service de gestion des clubs opérationnel")
                    .build();
        } catch (Exception e) {
            return Health.down()
                    .withDetail("club", "Service de gestion des clubs indisponible")
                    .withException(e)
                    .build();
        }
    }
}
