package com.example.feedback_service.exception;

public class FeedbackAlreadyExistsException extends RuntimeException {

    public FeedbackAlreadyExistsException(Long eventId, Long studentId) {
        super("L'étudiant " + studentId + " a déjà soumis un feedback pour l'événement " + eventId);
    }

    public FeedbackAlreadyExistsException(String message) {
        super(message);
    }
}
