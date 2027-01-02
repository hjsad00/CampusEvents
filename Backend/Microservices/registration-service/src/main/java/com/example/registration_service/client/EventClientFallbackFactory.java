package com.example.registration_service.client;

import com.example.registration_service.exception.RemoteAuthException;
import com.example.registration_service.exception.RemoteEventNotFoundException;
import com.example.registration_service.exception.RemoteServiceUnavailableException;
import feign.FeignException;
import feign.codec.DecodeException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.stereotype.Component;

/**
 * Fallback Resilience4j pour EventClient :
 * préserve 404, 401/403 et DecodeException (502), et renvoie 503 sans jamais valider d'inscription en cas d'indisponibilité.
 */
@Component
public class EventClientFallbackFactory implements FallbackFactory<EventClient> {

    private static final Logger log = LoggerFactory.getLogger(EventClientFallbackFactory.class);

    @Override
    public EventClient create(Throwable cause) {
        return id -> {
            Throwable root = unwrap(cause);
            if (root instanceof RemoteEventNotFoundException notFound) {
                throw notFound;
            }
            if (root instanceof FeignException.NotFound notFound) {
                throw notFound;
            }
            if (root instanceof RemoteAuthException authEx) {
                throw authEx;
            }
            if (root instanceof FeignException.Unauthorized unauthorized) {
                throw unauthorized;
            }
            if (root instanceof FeignException.Forbidden forbidden) {
                throw forbidden;
            }
            if (root instanceof DecodeException decodeEx) {
                throw decodeEx;
            }
            log.warn("Fallback Resilience4j activé pour event-service (eventId={}) : {}", id, cause.getMessage());
            throw new RemoteServiceUnavailableException(
                    "Service event-service temporairement indisponible pour vérifier l'événement " + id,
                    cause
            );
        };
    }

    private Throwable unwrap(Throwable throwable) {
        Throwable current = throwable;
        while (current != null) {
            if (current instanceof RemoteEventNotFoundException
                    || current instanceof RemoteAuthException
                    || current instanceof DecodeException
                    || current instanceof FeignException.NotFound
                    || current instanceof FeignException.Unauthorized
                    || current instanceof FeignException.Forbidden) {
                return current;
            }
            if (current.getCause() == current) {
                break;
            }
            current = current.getCause();
        }
        return throwable;
    }
}
