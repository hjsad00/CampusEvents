package com.example.feedback_service.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "campusevents.feedback")
public class FeedbackProperties {

    private String banner = "AVIS ET FEEDBACKS CAMPUSEVENTS";
    private boolean moderationEnabled = true;
    private int minRating = 1;
    private int maxRating = 5;

    public String getBanner() {
        return banner;
    }

    public void setBanner(String banner) {
        this.banner = banner;
    }

    public boolean isModerationEnabled() {
        return moderationEnabled;
    }

    public void setModerationEnabled(boolean moderationEnabled) {
        this.moderationEnabled = moderationEnabled;
    }

    public int getMinRating() {
        return minRating;
    }

    public void setMinRating(int minRating) {
        this.minRating = minRating;
    }

    public int getMaxRating() {
        return maxRating;
    }

    public void setMaxRating(int maxRating) {
        this.maxRating = maxRating;
    }
}
