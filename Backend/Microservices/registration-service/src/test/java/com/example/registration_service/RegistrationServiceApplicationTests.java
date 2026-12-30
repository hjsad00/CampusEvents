package com.example.registration_service;

import com.example.registration_service.client.EventClient;
import com.example.registration_service.dto.EventDTO;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class RegistrationServiceApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtAuthenticationConverter jwtAuthenticationConverter;

    @MockitoBean
    private EventClient eventClient;

    private RequestPostProcessor keycloakToken(String... roles) {
        Jwt jwt = Jwt.withTokenValue("mock-token")
                .header("alg", "RS256")
                .subject("student-test")
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(300))
                .claim("realm_access", Map.of("roles", List.of(roles)))
                .build();
        return SecurityMockMvcRequestPostProcessors.authentication(jwtAuthenticationConverter.convert(jwt));
    }

    @Test
    void contextLoads() {
    }

    @Test
    void jwtConverterExtractsRealmAccessRolesWithRolePrefix() {
        Jwt jwt = Jwt.withTokenValue("mock-token")
                .header("alg", "RS256")
                .subject("student-test")
                .claim("realm_access", Map.of("roles", List.of("user", "club_manager", "admin")))
                .build();

        var auth = jwtAuthenticationConverter.convert(jwt);
        assertThat(auth.getAuthorities())
                .extracting("authority")
                .containsExactlyInAnyOrder("ROLE_user", "ROLE_club_manager", "ROLE_admin");
    }

    @Test
    void protectedEndpointsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/registrations"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put("/api/registrations/tickets/1/checkin"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void studentRoleGetsForbiddenOnManagerEndpoints() throws Exception {
        mockMvc.perform(put("/api/registrations/2/promote").with(keycloakToken("user")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(put("/api/registrations/tickets/1/checkin").with(keycloakToken("user")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(delete("/api/registrations/1").with(keycloakToken("user")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void clubManagerCanPromoteAndCheckInTicket() throws Exception {
        mockMvc.perform(put("/api/registrations/2/promote").with(keycloakToken("club_manager")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));

        mockMvc.perform(put("/api/registrations/tickets/1/checkin")
                        .param("managerId", "club-mgr-1")
                        .with(keycloakToken("club_manager")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("USED"));
    }

    @Test
    void invalidPayloadReturnsBadRequest() throws Exception {
        mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.eventId").exists())
                .andExpect(jsonPath("$.fieldErrors.userId").exists());
    }

    @Test
    void fullEventAutomaticallyPlacesNewRegistrationOnWaitlistViaFeign() throws Exception {
        EventDTO fullEvent = new EventDTO();
        fullEvent.setId(99L);
        fullEvent.setNom("Conférence Saturée");
        fullEvent.setStatut("PUBLISHED");
        fullEvent.setMaxParticipants(1);

        when(eventClient.getEventById(99L)).thenReturn(fullEvent);

        mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":99,\"userId\":\"student-a\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));

        mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":99,\"userId\":\"student-b\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("WAITLISTED"))
                .andExpect(jsonPath("$.position").value(1));
    }
}
