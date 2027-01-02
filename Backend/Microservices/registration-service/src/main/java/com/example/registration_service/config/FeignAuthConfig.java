package com.example.registration_service.config;

import com.example.registration_service.exception.RemoteAuthException;
import com.example.registration_service.exception.RemoteEventNotFoundException;
import com.example.registration_service.exception.RemoteServiceUnavailableException;
import feign.FeignException;
import feign.RequestInterceptor;
import feign.Response;
import feign.codec.DecodeException;
import feign.codec.ErrorDecoder;
import io.github.resilience4j.circuitbreaker.CircuitBreakerConfig;
import io.github.resilience4j.timelimiter.TimeLimiterConfig;
import org.springframework.cloud.circuitbreaker.resilience4j.Resilience4JCircuitBreakerFactory;
import org.springframework.cloud.circuitbreaker.resilience4j.Resilience4JConfigBuilder;
import org.springframework.cloud.client.circuitbreaker.Customizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.Duration;
import java.util.Collection;
import java.util.List;
import java.util.concurrent.AbstractExecutorService;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * Configure la propagation JWT sur OpenFeign (y compris dans les threads Resilience4j),
 * le décodeur d'erreurs distant et le circuit breaker Resilience4j.
 */
@Configuration
public class FeignAuthConfig {

    @Bean
    public RequestInterceptor bearerTokenInterceptor() {
        return template -> {
            if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
                String authorization = attrs.getRequest().getHeader(HttpHeaders.AUTHORIZATION);
                if (authorization != null && !authorization.isBlank()) {
                    template.header(HttpHeaders.AUTHORIZATION, authorization);
                    return;
                }
            }
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication != null && authentication.getPrincipal() instanceof Jwt jwt) {
                template.header(HttpHeaders.AUTHORIZATION, "Bearer " + jwt.getTokenValue());
            }
        };
    }

    @Bean
    public ErrorDecoder feignErrorDecoder() {
        return new ErrorDecoder() {
            private final ErrorDecoder defaultDecoder = new Default();

            @Override
            public Exception decode(String methodKey, Response response) {
                int status = response.status();
                if (status == HttpStatus.NOT_FOUND.value()) {
                    return new RemoteEventNotFoundException(
                            "Ressource introuvable sur le microservice distant (404)"
                    );
                }
                if (status == HttpStatus.UNAUTHORIZED.value()) {
                    return new RemoteAuthException(
                            HttpStatus.UNAUTHORIZED,
                            "Jeton JWT invalide ou refusé par event-service (401)"
                    );
                }
                if (status == HttpStatus.FORBIDDEN.value()) {
                    return new RemoteAuthException(
                            HttpStatus.FORBIDDEN,
                            "Accès refusé par event-service (403)"
                    );
                }
                if (status == HttpStatus.SERVICE_UNAVAILABLE.value() || status >= 500) {
                    return new RemoteServiceUnavailableException(
                            "Service distant indisponible (" + status + ")"
                    );
                }
                return defaultDecoder.decode(methodKey, response);
            }
        };
    }

    @Bean
    public Customizer<Resilience4JCircuitBreakerFactory> resilience4jCircuitBreakerCustomizer() {
        ExecutorService contextExecutor = new ContextPropagatingExecutorService(
                Executors.newCachedThreadPool()
        );
        return factory -> {
            factory.configureExecutorService(contextExecutor);
            factory.configureGroupExecutorService(group -> contextExecutor);
            factory.configureDefault(id -> new Resilience4JConfigBuilder(id)
                    .circuitBreakerConfig(CircuitBreakerConfig.custom()
                            .slidingWindowSize(5)
                            .minimumNumberOfCalls(3)
                            .failureRateThreshold(50)
                            .waitDurationInOpenState(Duration.ofSeconds(10))
                            .ignoreExceptions(
                                    RemoteEventNotFoundException.class,
                                    RemoteAuthException.class,
                                    FeignException.NotFound.class,
                                    FeignException.Unauthorized.class,
                                    FeignException.Forbidden.class,
                                    DecodeException.class
                            )
                            .build())
                    .timeLimiterConfig(TimeLimiterConfig.custom()
                            .timeoutDuration(Duration.ofSeconds(4))
                            .build())
                    .build());
        };
    }

    /**
     * Propage RequestContextHolder et SecurityContextHolder vers les threads utilisés par Resilience4j TimeLimiter.
     */
    private static final class ContextPropagatingExecutorService extends AbstractExecutorService {

        private final ExecutorService delegate;

        private ContextPropagatingExecutorService(ExecutorService delegate) {
            this.delegate = delegate;
        }

        private Runnable wrap(Runnable task) {
            RequestAttributes requestAttributes = RequestContextHolder.getRequestAttributes();
            SecurityContext securityContext = SecurityContextHolder.getContext();
            return () -> {
                RequestAttributes previousAttrs = RequestContextHolder.getRequestAttributes();
                SecurityContext previousSec = SecurityContextHolder.getContext();
                try {
                    if (requestAttributes != null) {
                        RequestContextHolder.setRequestAttributes(requestAttributes);
                    } else {
                        RequestContextHolder.resetRequestAttributes();
                    }
                    SecurityContextHolder.setContext(securityContext);
                    task.run();
                } finally {
                    if (previousAttrs != null) {
                        RequestContextHolder.setRequestAttributes(previousAttrs);
                    } else {
                        RequestContextHolder.resetRequestAttributes();
                    }
                    SecurityContextHolder.setContext(previousSec);
                }
            };
        }

        @Override
        public <T> List<java.util.concurrent.Future<T>> invokeAll(
                Collection<? extends Callable<T>> tasks,
                long timeout,
                TimeUnit unit
        ) throws InterruptedException {
            return delegate.invokeAll(tasks.stream().map(this::wrapCallable).toList(), timeout, unit);
        }

        private <T> Callable<T> wrapCallable(Callable<T> task) {
            RequestAttributes requestAttributes = RequestContextHolder.getRequestAttributes();
            SecurityContext securityContext = SecurityContextHolder.getContext();
            return () -> {
                RequestAttributes previousAttrs = RequestContextHolder.getRequestAttributes();
                SecurityContext previousSec = SecurityContextHolder.getContext();
                try {
                    if (requestAttributes != null) {
                        RequestContextHolder.setRequestAttributes(requestAttributes);
                    } else {
                        RequestContextHolder.resetRequestAttributes();
                    }
                    SecurityContextHolder.setContext(securityContext);
                    return task.call();
                } finally {
                    if (previousAttrs != null) {
                        RequestContextHolder.setRequestAttributes(previousAttrs);
                    } else {
                        RequestContextHolder.resetRequestAttributes();
                    }
                    SecurityContextHolder.setContext(previousSec);
                }
            };
        }

        @Override
        public void execute(Runnable command) {
            delegate.execute(wrap(command));
        }

        @Override
        public <T> java.util.concurrent.Future<T> submit(Callable<T> task) {
            return delegate.submit(wrapCallable(task));
        }

        @Override
        public java.util.concurrent.Future<?> submit(Runnable task) {
            return delegate.submit(wrap(task));
        }

        @Override
        public <T> java.util.concurrent.Future<T> submit(Runnable task, T result) {
            return delegate.submit(wrap(task), result);
        }

        @Override
        public void shutdown() {
            delegate.shutdown();
        }

        @Override
        public List<Runnable> shutdownNow() {
            return delegate.shutdownNow();
        }

        @Override
        public boolean isShutdown() {
            return delegate.isShutdown();
        }

        @Override
        public boolean isTerminated() {
            return delegate.isTerminated();
        }

        @Override
        public boolean awaitTermination(long timeout, TimeUnit unit) throws InterruptedException {
            return delegate.awaitTermination(timeout, unit);
        }

        @Override
        public <T> List<java.util.concurrent.Future<T>> invokeAll(Collection<? extends Callable<T>> tasks)
                throws InterruptedException {
            return delegate.invokeAll(tasks.stream().map(this::wrapCallable).toList());
        }
    }
}
