package com.example.registration_service.exception;

/**
 * Exception levée lorsque l'événement demandé est introuvable dans event-service (404).
 */
public class RemoteEventNotFoundException extends RuntimeException {
    public RemoteEventNotFoundException(String message) {
        super(message);
    }
}
