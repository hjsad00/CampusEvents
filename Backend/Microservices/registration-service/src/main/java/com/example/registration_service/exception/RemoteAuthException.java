package com.example.registration_service.exception;

import org.springframework.http.HttpStatus;

/**
 * Propage les erreurs d'authentification ou d'autorisation (401/403) retournées par event-service.
 */
public class RemoteAuthException extends RuntimeException {

    private final HttpStatus status;

    public RemoteAuthException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
