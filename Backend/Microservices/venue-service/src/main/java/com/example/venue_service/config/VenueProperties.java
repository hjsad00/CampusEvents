package com.example.venue_service.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "campusevents.venue")
public class VenueProperties {

    private String bookingHeader = "RESERVATION DE SALLE";
    private String defaultStatus = "ACTIVE";
    private boolean autoApprove = false;

    public String getBookingHeader() {
        return bookingHeader;
    }

    public void setBookingHeader(String bookingHeader) {
        this.bookingHeader = bookingHeader;
    }

    public String getDefaultStatus() {
        return defaultStatus;
    }

    public void setDefaultStatus(String defaultStatus) {
        this.defaultStatus = defaultStatus;
    }

    public boolean isAutoApprove() {
        return autoApprove;
    }

    public void setAutoApprove(boolean autoApprove) {
        this.autoApprove = autoApprove;
    }
}
