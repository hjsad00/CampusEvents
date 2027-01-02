package com.example.registration_service;

import com.example.registration_service.repository.RegistrationRepository;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Test d'intégration réel d'OpenFeign + LoadBalancer + FeignErrorDecoder + Resilience4j
 * sans mocker EventClient, face à un serveur HTTP local simulé.
 */
@SpringBootTest(properties = "spring.cloud.discovery.enabled=true")
@AutoConfigureMockMvc
class EventClientFeignResilienceTest {

    private static final HttpServer MOCK_EVENT_SERVER;
    private static final int SERVER_PORT;
    private static final AtomicReference<String> LAST_AUTH_HEADER = new AtomicReference<>();

    static {
        try {
            MOCK_EVENT_SERVER = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            SERVER_PORT = MOCK_EVENT_SERVER.getAddress().getPort();
            MOCK_EVENT_SERVER.createContext("/api/events/", exchange -> {
                LAST_AUTH_HEADER.set(exchange.getRequestHeaders().getFirst("Authorization"));
                String path = exchange.getRequestURI().getPath();
                int statusCode = 200;
                String body = "{\"id\":1,\"nom\":\"Hackathon Live\",\"statut\":\"PUBLISHED\",\"maxParticipants\":10}";

                if (path.endsWith("/404")) {
                    statusCode = 404;
                    body = "{\"message\":\"Not Found\"}";
                } else if (path.endsWith("/401")) {
                    statusCode = 401;
                    body = "{\"message\":\"Unauthorized\"}";
                } else if (path.endsWith("/403")) {
                    statusCode = 403;
                    body = "{\"message\":\"Forbidden\"}";
                } else if (path.endsWith("/502")) {
                    statusCode = 200;
                    body = "{invalid-json-payload";
                } else if (path.endsWith("/503")) {
                    statusCode = 503;
                    body = "{\"message\":\"Service Unavailable\"}";
                } else if (path.endsWith("/504")) {
                    try {
                        Thread.sleep(3300);
                    } catch (InterruptedException ignored) {
                        Thread.currentThread().interrupt();
                    }
                }

                byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", "application/json");
                exchange.sendResponseHeaders(statusCode, bytes.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(bytes);
                }
            });
            MOCK_EVENT_SERVER.start();
        } catch (IOException e) {
            throw new RuntimeException(e);
        }
    }

    @DynamicPropertySource
    static void configureDiscoveryInstance(DynamicPropertyRegistry registry) {
        registry.add("spring.cloud.discovery.client.simple.instances.event-service[0].uri",
                () -> "http://127.0.0.1:" + SERVER_PORT);
    }

    @AfterAll
    static void tearDownServer() {
        MOCK_EVENT_SERVER.stop(0);
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private RegistrationRepository registrationRepository;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    void feignPropagatesJwtThroughResilience4jAndMaps404_401_403_502_503_AndTimeout() throws Exception {
        when(jwtDecoder.decode(anyString())).thenAnswer(inv -> {
            String rawToken = inv.getArgument(0);
            return Jwt.withTokenValue(rawToken)
                    .header("alg", "RS256")
                    .subject("sub-feign")
                    .claim("preferred_username", "feign-tester")
                    .issuedAt(Instant.now())
                    .expiresAt(Instant.now().plusSeconds(300))
                    .claim("realm_access", Map.of("roles", List.of("user")))
                    .build();
        });

        LAST_AUTH_HEADER.set(null);

        mockMvc.perform(get("/api/registrations/event/1/details")
                        .header("Authorization", "Bearer jwt-propagated-secret"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nom").value("Hackathon Live"));

        assertThat(LAST_AUTH_HEADER.get()).isEqualTo("Bearer jwt-propagated-secret");

        mockMvc.perform(get("/api/registrations/event/404/details")
                        .header("Authorization", "Bearer jwt-404"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        mockMvc.perform(get("/api/registrations/event/401/details")
                        .header("Authorization", "Bearer jwt-401"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        mockMvc.perform(get("/api/registrations/event/403/details")
                        .header("Authorization", "Bearer jwt-403"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(get("/api/registrations/event/502/details")
                        .header("Authorization", "Bearer jwt-502"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.status").value(502));

        // 503 via fallback Resilience4j sans jamais valider l'inscription
        mockMvc.perform(post("/api/registrations")
                        .header("Authorization", "Bearer jwt-503")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":503}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value(503));
        assertThat(registrationRepository.findByEventId(503L)).isEmpty();

        // Timeout Feign 3s -> fallback Resilience4j 503 sans valider l'inscription
        mockMvc.perform(post("/api/registrations")
                        .header("Authorization", "Bearer jwt-504")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":504}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value(503));
        assertThat(registrationRepository.findByEventId(504L)).isEmpty();
    }
}
