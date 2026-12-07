package com.example.feedback_service.exception;

public class FeedbackNotFoundException extends RuntimeException {

    public FeedbackNotFoundException(Long id) {
        super("Feedback introuvable avec l'identifiant : " + id);
    }

    public FeedbackNotFoundException(String message) {
        super(message);
    }
}
