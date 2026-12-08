package com.example.event_service.exception;

/**
 * Thrown when a business rule conflict occurs (HTTP 409).
 */
public class BusinessConflictException extends RuntimeException {
    public BusinessConflictException(String message) {
        super(message);
    }
}
