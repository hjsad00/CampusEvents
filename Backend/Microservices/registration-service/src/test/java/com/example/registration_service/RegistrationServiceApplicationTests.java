package com.example.registration_service;

import com.example.registration_service.client.EventClient;
import com.example.registration_service.dto.EventDTO;
import com.example.registration_service.exception.RemoteAuthException;
import com.example.registration_service.exception.RemoteEventNotFoundException;
import com.example.registration_service.exception.RemoteServiceUnavailableException;
import com.example.registration_service.model.Registration;
import com.example.registration_service.model.RegistrationStatus;
import com.example.registration_service.model.Ticket;
import com.example.registration_service.model.TicketStatus;
import com.example.registration_service.repository.RegistrationRepository;
import com.example.registration_service.repository.TicketRepository;
import com.example.registration_service.service.RegistrationService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import feign.Request;
import feign.codec.DecodeException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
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

    @Autowired
    private RegistrationService registrationService;

    @Autowired
    private RegistrationRepository registrationRepository;

    @Autowired
    private TicketRepository ticketRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private EventClient eventClient;

    private RequestPostProcessor keycloakToken(String username, String... roles) {
        Jwt jwt = Jwt.withTokenValue("mock-token-" + username)
                .header("alg", "RS256")
                .subject("sub-" + username)
                .claim("preferred_username", username)
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(300))
                .claim("realm_access", Map.of("roles", List.of(roles)))
                .build();
        return SecurityMockMvcRequestPostProcessors.authentication(jwtAuthenticationConverter.convert(jwt));
    }

    private RequestPostProcessor keycloakSubjectOnlyToken(String subject, String... roles) {
        Jwt jwt = Jwt.withTokenValue("mock-token-" + subject)
                .header("alg", "RS256")
                .subject(subject)
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(300))
                .claim("realm_access", Map.of("roles", List.of(roles)))
                .build();
        return SecurityMockMvcRequestPostProcessors.authentication(jwtAuthenticationConverter.convert(jwt));
    }

    private EventDTO openEvent(Long id, int maxParticipants) {
        EventDTO dto = new EventDTO();
        dto.setId(id);
        dto.setNom("Événement " + id);
        dto.setStatut("PUBLISHED");
        dto.setDate("2027-03-01");
        dto.setLieu("Amphi A");
        dto.setMaxParticipants(maxParticipants);
        return dto;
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
    void protectedEndpointsRequireAuthentication401() throws Exception {
        mockMvc.perform(get("/api/registrations"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put("/api/registrations/tickets/1/checkin"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/actuator/env"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/actuator/refresh"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void studentRoleGetsForbiddenOnManagerEndpoints403() throws Exception {
        mockMvc.perform(put("/api/registrations/1")
                        .with(keycloakToken("student-1", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CONFIRMED\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(put("/api/registrations/2/promote").with(keycloakToken("student-1", "user")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(put("/api/registrations/tickets/1/checkin").with(keycloakToken("student-1", "user")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(post("/api/registrations/tickets")
                        .with(keycloakToken("student-1", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"registrationId\":1}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(put("/api/registrations/tickets/1")
                        .with(keycloakToken("student-1", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"USED\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(delete("/api/registrations/1").with(keycloakToken("student-1", "user")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(delete("/api/registrations/tickets/1").with(keycloakToken("student-1", "user")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void clubManagerCanPromoteAndCheckInTicket() throws Exception {
        mockMvc.perform(put("/api/registrations/2/promote").with(keycloakToken("manager-1", "club_manager")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.position").doesNotExist());

        mockMvc.perform(put("/api/registrations/tickets/1/checkin")
                        .param("managerId", "club-mgr-1")
                        .with(keycloakToken("manager-1", "club_manager")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("USED"))
                .andExpect(jsonPath("$.checkedInBy").value("club-mgr-1"));
    }

    @Test
    void invalidPayloadReturnsBadRequest400() throws Exception {
        mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("student-1", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.eventId").exists());
    }

    @Test
    void createUsesJwtSubjectFallbackAndServerFixesFields201() throws Exception {
        when(eventClient.getEventById(100L)).thenReturn(openEvent(100L, 10));

        mockMvc.perform(post("/api/registrations")
                        .with(keycloakSubjectOnlyToken("sub-fallback-user", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":999,\"eventId\":100,\"userId\":\"spoofed\",\"status\":\"CANCELLED\",\"position\":99,\"registeredAt\":\"2000-01-01T00:00:00\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.userId").value("sub-fallback-user"))
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.position").doesNotExist())
                .andExpect(jsonPath("$.registeredAt").isNotEmpty());
    }

    @Test
    void fullEventAutomaticallyPlacesNewRegistrationOnWaitlistViaFeign() throws Exception {
        when(eventClient.getEventById(99L)).thenReturn(openEvent(99L, 1));

        mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("student-a", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":99,\"userId\":\"spoofed-body\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.userId").value("student-a"))
                .andExpect(jsonPath("$.status").value("CONFIRMED"));

        mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("student-b", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":99}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.userId").value("student-b"))
                .andExpect(jsonPath("$.status").value("WAITLISTED"))
                .andExpect(jsonPath("$.position").value(1));
    }

    @Test
    void getByIdEnrichesWithEventAndRejectsOtherStudent403() throws Exception {
        when(eventClient.getEventById(101L)).thenReturn(openEvent(101L, 5));

        MvcResult result = mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("owner-101", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":101}"))
                .andExpect(status().isCreated())
                .andReturn();

        Long regId = objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/api/registrations/" + regId).with(keycloakToken("owner-101", "user")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(regId))
                .andExpect(jsonPath("$.event.id").value(101))
                .andExpect(jsonPath("$.event.nom").value("Événement 101"));

        mockMvc.perform(get("/api/registrations/" + regId).with(keycloakToken("other-student", "user")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/registrations/" + regId).with(keycloakToken("admin-1", "admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.event.id").value(101));
    }

    @Test
    void cancelledEventReturnsConflict409() throws Exception {
        EventDTO cancelled = openEvent(102L, 20);
        cancelled.setStatut("CANCELLED");
        when(eventClient.getEventById(102L)).thenReturn(cancelled);

        mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("elyes", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":102}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));

        assertThat(registrationRepository.findByEventId(102L)).isEmpty();
    }

    @Test
    void duplicateActiveReturns409_UniqueConstraintEnforced_AndReRegistrationAllowedAfterCancel() throws Exception {
        when(eventClient.getEventById(103L)).thenReturn(openEvent(103L, 5));

        MvcResult first = mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("tanta", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":103}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andReturn();
        Long regId = objectMapper.readTree(first.getResponse().getContentAsString()).get("id").asLong();

        // Doublon actif -> 409
        mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("tanta", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":103}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));

        // Vérification directe de la contrainte d'unicité en base
        Registration rawDuplicate = new Registration(
                null, 103L, "tanta", RegistrationStatus.WAITLISTED, 1, LocalDateTime.now());
        assertThatThrownBy(() -> registrationRepository.saveAndFlush(rawDuplicate))
                .isInstanceOf(DataIntegrityViolationException.class);

        // Annulation d'un autre étudiant -> 403
        mockMvc.perform(put("/api/registrations/" + regId + "/cancel")
                        .with(keycloakToken("intruder", "user")))
                .andExpect(status().isForbidden());

        // Annulation par le propriétaire -> CANCELLED + billet CANCELLED
        mockMvc.perform(put("/api/registrations/" + regId + "/cancel")
                        .with(keycloakToken("tanta", "user")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        Ticket cancelledTicket = ticketRepository.findByRegistrationId(regId).orElseThrow();
        assertThat(cancelledTicket.getStatus()).isEqualTo(TicketStatus.CANCELLED);

        // Réinscription autorisée après annulation -> 201
        mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("tanta", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":103}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
    }

    @Test
    void cancellingConfirmedSpotPromotesFirstWaitlistedAndIssuesTicket() throws Exception {
        when(eventClient.getEventById(104L)).thenReturn(openEvent(104L, 1));

        MvcResult r1 = mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("alice-104", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":104}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andReturn();
        Long regAlice = objectMapper.readTree(r1.getResponse().getContentAsString()).get("id").asLong();

        MvcResult r2 = mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("bob-104", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":104}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("WAITLISTED"))
                .andExpect(jsonPath("$.position").value(1))
                .andReturn();
        Long regBob = objectMapper.readTree(r2.getResponse().getContentAsString()).get("id").asLong();

        MvcResult r3 = mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("carol-104", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":104}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("WAITLISTED"))
                .andExpect(jsonPath("$.position").value(2))
                .andReturn();
        Long regCarol = objectMapper.readTree(r3.getResponse().getContentAsString()).get("id").asLong();

        assertThat(ticketRepository.findByRegistrationId(regBob)).isEmpty();

        mockMvc.perform(put("/api/registrations/" + regAlice + "/cancel")
                        .with(keycloakToken("alice-104", "user")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        Registration promotedBob = registrationRepository.findById(regBob).orElseThrow();
        assertThat(promotedBob.getStatus()).isEqualTo(RegistrationStatus.CONFIRMED);
        assertThat(promotedBob.getPosition()).isNull();

        Ticket bobTicket = ticketRepository.findByRegistrationId(regBob).orElseThrow();
        assertThat(bobTicket.getStatus()).isEqualTo(TicketStatus.VALID);

        Registration shiftedCarol = registrationRepository.findById(regCarol).orElseThrow();
        assertThat(shiftedCarol.getStatus()).isEqualTo(RegistrationStatus.WAITLISTED);
        assertThat(shiftedCarol.getPosition()).isEqualTo(1);
    }

    @Test
    void angularListsDoNotReturn403ToStudents_MaskOtherUsersAndFilterTickets() throws Exception {
        when(eventClient.getEventById(105L)).thenReturn(openEvent(105L, 5));

        MvcResult rAlice = mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("alice-105", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":105}"))
                .andExpect(status().isCreated())
                .andReturn();
        Long regAlice = objectMapper.readTree(rAlice.getResponse().getContentAsString()).get("id").asLong();

        MvcResult rBob = mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("bob-105", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":105}"))
                .andExpect(status().isCreated())
                .andReturn();
        Long regBob = objectMapper.readTree(rBob.getResponse().getContentAsString()).get("id").asLong();
        Long bobTicketId = ticketRepository.findByRegistrationId(regBob).orElseThrow().getId();

        // Liste globale filtrée par eventId : 200 pour l'étudiant, userId des tiers masqué en "***"
        mockMvc.perform(get("/api/registrations")
                        .param("eventId", "105")
                        .with(keycloakToken("alice-105", "user")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].userId", containsInAnyOrder("alice-105", "***")));

        mockMvc.perform(get("/api/registrations/event/105")
                        .with(keycloakToken("alice-105", "user")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].userId", containsInAnyOrder("alice-105", "***")));

        // Filtres combinés eventId + userId pour club_manager / admin (non masqué)
        mockMvc.perform(get("/api/registrations")
                        .param("eventId", "105")
                        .param("userId", "bob-105")
                        .with(keycloakToken("manager-1", "club_manager")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].userId").value("bob-105"));

        // Tentative de filtrer un autre étudiant -> 403
        mockMvc.perform(get("/api/registrations")
                        .param("userId", "bob-105")
                        .with(keycloakToken("alice-105", "user")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/registrations/user/bob-105")
                        .with(keycloakToken("alice-105", "user")))
                .andExpect(status().isForbidden());

        // Liste billets : ne renvoie que les billets de l'étudiant connecté
        mockMvc.perform(get("/api/registrations/tickets")
                        .with(keycloakToken("alice-105", "user")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].registrationId", hasItem(regAlice.intValue())))
                .andExpect(jsonPath("$[*].registrationId", not(hasItem(regBob.intValue()))));

        // Accès direct au billet d'un autre étudiant -> 403
        mockMvc.perform(get("/api/registrations/tickets/" + bobTicketId)
                        .with(keycloakToken("alice-105", "user")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/registrations/tickets/registration/" + regBob)
                        .with(keycloakToken("alice-105", "user")))
                .andExpect(status().isForbidden());
    }

    @Test
    void remoteErrorsReturn404_502_503_AndPropagate401_403WithoutSaving() throws Exception {
        when(eventClient.getEventById(404L))
                .thenThrow(new RemoteEventNotFoundException("Événement 404 introuvable"));
        mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("err-user", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":404}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        Request dummyReq = Request.create(
                Request.HttpMethod.GET, "/api/events/502", Map.of(), null, StandardCharsets.UTF_8, null);
        when(eventClient.getEventById(502L))
                .thenThrow(new DecodeException(502, "JSON invalide", dummyReq));
        mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("err-user", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":502}"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.status").value(502));

        when(eventClient.getEventById(503L))
                .thenThrow(new RemoteServiceUnavailableException("event-service arrêté"));
        mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("err-user", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":503}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value(503));
        assertThat(registrationRepository.findByEventId(503L)).isEmpty();

        when(eventClient.getEventById(401L))
                .thenThrow(new RemoteAuthException(HttpStatus.UNAUTHORIZED, "401 event-service"));
        mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("err-user", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":401}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        when(eventClient.getEventById(403L))
                .thenThrow(new RemoteAuthException(HttpStatus.FORBIDDEN, "403 event-service"));
        mockMvc.perform(post("/api/registrations")
                        .with(keycloakToken("err-user", "user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventId\":403}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void concurrentLastSpotRequestsNeverOverbook() throws Exception {
        when(eventClient.getEventById(106L)).thenReturn(openEvent(106L, 1));

        int threads = 6;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch startGate = new CountDownLatch(1);
        List<Future<RegistrationStatus>> futures = new ArrayList<>();

        for (int i = 0; i < threads; i++) {
            final String user = "concurrent-student-" + i;
            futures.add(pool.submit(() -> {
                startGate.await(5, TimeUnit.SECONDS);
                return registrationService.create(
                        new com.example.registration_service.dto.RegistrationRequest(106L),
                        user
                ).getStatus();
            }));
        }

        startGate.countDown();
        List<RegistrationStatus> statuses = new ArrayList<>();
        for (Future<RegistrationStatus> f : futures) {
            statuses.add(f.get(10, TimeUnit.SECONDS));
        }
        pool.shutdown();

        long confirmed = statuses.stream().filter(s -> s == RegistrationStatus.CONFIRMED).count();
        long waitlisted = statuses.stream().filter(s -> s == RegistrationStatus.WAITLISTED).count();
        assertThat(confirmed).isEqualTo(1);
        assertThat(waitlisted).isEqualTo(threads - 1);
        assertThat(registrationRepository.countByEventIdAndStatus(106L, RegistrationStatus.CONFIRMED)).isEqualTo(1);
    }

    @Test
    void actuatorHealthInfoMetricsArePublicAndOtherActuatorEndpointsRequireAdmin() throws Exception {
        MvcResult healthRes = mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.components.registration.status").value("UP"))
                .andExpect(jsonPath("$.components.registration.details.service").value("registration-service"))
                .andReturn();

        JsonNode healthJson = objectMapper.readTree(healthRes.getResponse().getContentAsString());
        assertThat(healthJson.path("components").path("registration").path("details").has("registrationsCount")).isTrue();

        mockMvc.perform(get("/actuator/info"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.app.name").value("registration-service"));

        mockMvc.perform(get("/actuator/metrics"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.names").isArray());

        // Étudiant et club_manager -> 403 sur les autres endpoints Actuator
        mockMvc.perform(get("/actuator/env").with(keycloakToken("elyes", "user")))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/actuator/refresh").with(keycloakToken("manager-1", "club_manager")))
                .andExpect(status().isForbidden());

        // Admin -> 200
        mockMvc.perform(get("/actuator/env").with(keycloakToken("admin-1", "admin")))
                .andExpect(status().isOk());
        mockMvc.perform(post("/actuator/refresh").with(keycloakToken("admin-1", "admin")))
                .andExpect(status().isOk());
    }
}
