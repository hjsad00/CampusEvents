package com.example.event_service.exception;

/**
 * Thrown when request parameters violate input business rules (HTTP 400).
 */
public class InvalidRequestException extends RuntimeException {
    public InvalidRequestException(String message) {
        super(message);
    }
}
