package com.example.registration_service.exception;

/**
 * Exception levée en cas de conflit métier (409 Conflict).
 */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}
