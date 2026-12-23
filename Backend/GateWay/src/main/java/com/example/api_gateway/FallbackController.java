package com.example.api_gateway;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
public class FallbackController {

    @RequestMapping("/fallback/registration")
    public Mono<ResponseEntity<Map<String, Object>>> registrationFallback() {
        return Mono.just(ResponseEntity.ok(Map.of(
                "message", "Service Registration temporairement indisponible",
                "degraded", true
        )));
    }

    @RequestMapping("/fallback/venue")
    public Mono<ResponseEntity<Map<String, Object>>> venueFallback() {
        return Mono.just(ResponseEntity.ok(Map.of(
                "message", "Service Venue temporairement indisponible",
                "degraded", true
        )));
    }

    @RequestMapping("/fallback/event")
    public Mono<ResponseEntity<Map<String, Object>>> eventFallback() {
        return Mono.just(ResponseEntity.ok(Map.of(
                "message", "Service Event temporairement indisponible",
                "degraded", true
        )));
    }

    @RequestMapping("/fallback/club")
    public Mono<ResponseEntity<Map<String, Object>>> clubFallback() {
        return Mono.just(ResponseEntity.ok(Map.of(
                "message", "Service Club temporairement indisponible",
                "degraded", true
        )));
    }

    @RequestMapping("/fallback/feedback")
    public Mono<ResponseEntity<Map<String, Object>>> feedbackFallback() {
        return Mono.just(ResponseEntity.ok(Map.of(
                "message", "Service Feedback temporairement indisponible",
                "degraded", true
        )));
    }

    @RequestMapping("/fallback/ml")
    public Mono<ResponseEntity<Map<String, Object>>> mlFallback() {
        return Mono.just(ResponseEntity.ok(Map.of(
                "message", "Service ML temporairement indisponible",
                "degraded", true
        )));
    }
}
