package com.example.event_service.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Dynamic event-service properties loaded from Config Server and refreshed on /actuator/refresh or /actuator/busrefresh.
 */
@Component
@ConfigurationProperties(prefix = "campusevents.event")
public class EventProperties {

    private String banner = "GESTION DES EVENEMENTS CAMPUSEVENTS";
    private int defaultCapacity = 100;
    private boolean registrationOpen = true;

    public String getBanner() {
        return banner;
    }

    public void setBanner(String banner) {
        this.banner = banner;
    }

    public int getDefaultCapacity() {
        return defaultCapacity;
    }

    public void setDefaultCapacity(int defaultCapacity) {
        this.defaultCapacity = defaultCapacity;
    }

    public boolean isRegistrationOpen() {
        return registrationOpen;
    }

    public void setRegistrationOpen(boolean registrationOpen) {
        this.registrationOpen = registrationOpen;
    }
}
