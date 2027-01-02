package com.example.registration_service.exception;

/**
 * Exception levée lorsque event-service est indisponible (503 / timeout / circuit ouvert).
 */
public class RemoteServiceUnavailableException extends RuntimeException {
    public RemoteServiceUnavailableException(String message) {
        super(message);
    }

    public RemoteServiceUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
