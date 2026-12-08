package com.example.event_service;

import com.example.event_service.client.ClubClient;
import com.example.event_service.client.VenueClient;
import com.example.event_service.dto.CategoryRequest;
import com.example.event_service.dto.ClubDto;
import com.example.event_service.dto.EventRequest;
import com.example.event_service.dto.VenueDto;
import com.example.event_service.repository.CategoryRepository;
import com.example.event_service.repository.EventRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import feign.FeignException;
import feign.Request;
import feign.RequestTemplate;
import feign.codec.DecodeException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Map;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "eureka.client.enabled=false")
@AutoConfigureMockMvc
class EventControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @MockitoBean
    private ClubClient clubClient;

    @MockitoBean
    private VenueClient venueClient;

    private Long categoryId;

    @BeforeEach
    void setUp() throws Exception {
        eventRepository.deleteAll();
        categoryRepository.deleteAll();

        String catJson = mockMvc.perform(post("/api/events/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CategoryRequest("Tech"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        categoryId = objectMapper.readTree(catJson).get("id").asLong();

        when(clubClient.findById(1L)).thenReturn(
                new ClubDto(1L, "IEEE Esprit", "Tech club", "TECH", "ACTIVE", "user-1"));
        when(venueClient.findById(1L)).thenReturn(
                new VenueDto(1L, "Amphi A", "AMPHI", 100, "ACTIVE"));
    }

    @Test
    void crudLifecycleAndEnrichedGetShouldWork() throws Exception {
        LocalDateTime start = LocalDateTime.now().plusDays(2).withNano(0);
        LocalDateTime end = start.plusHours(3);

        EventRequest createReq = new EventRequest(
                "AI Hackathon", "Annual campus hackathon",
                start, end, 1L, 1L, 10L, 80, categoryId, "user-1");

        String createdJson = mockMvc.perform(post("/api/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("AI Hackathon"))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andReturn().getResponse().getContentAsString();

        long eventId = objectMapper.readTree(createdJson).get("id").asLong();

        mockMvc.perform(get("/api/events/" + eventId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.club.name").value("IEEE Esprit"))
                .andExpect(jsonPath("$.venue.name").value("Amphi A"));

        EventRequest updateReq = new EventRequest(
                "AI Hackathon 2.0", "Updated description",
                start, end, 1L, 1L, 10L, 90, categoryId, "user-1");

        mockMvc.perform(put("/api/events/" + eventId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("AI Hackathon 2.0"))
                .andExpect(jsonPath("$.maxParticipants").value(90));

        mockMvc.perform(patch("/api/events/" + eventId + "/publish"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"));

        mockMvc.perform(patch("/api/events/" + eventId + "/cancel"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        mockMvc.perform(delete("/api/events/" + eventId))
                .andExpect(status().isNoContent());
    }

    @Test
    void businessRulesAndRemoteErrorMappingShouldReturnExpectedStatuses() throws Exception {
        LocalDateTime start = LocalDateTime.now().plusDays(3).withNano(0);
        LocalDateTime end = start.plusHours(2);

        // Rule: past start date -> 400
        EventRequest pastReq = new EventRequest(
                "Past Event", "desc",
                LocalDateTime.now().minusDays(1), end, 1L, 1L, null, 50, categoryId, "u1");
        mockMvc.perform(post("/api/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(pastReq)))
                .andExpect(status().isBadRequest());

        // Rule: capacity exceeded -> 409
        EventRequest overCapReq = new EventRequest(
                "Huge Event", "desc", start, end, 1L, 1L, null, 150, categoryId, "u1");
        mockMvc.perform(post("/api/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(overCapReq)))
                .andExpect(status().isConflict());

        // Rule: club not ACTIVE -> 409
        when(clubClient.findById(2L)).thenReturn(
                new ClubDto(2L, "Old Club", "desc", "TECH", "SUSPENDED", "u2"));
        EventRequest suspendedClubReq = new EventRequest(
                "Suspended Club Event", "desc", start, end, 2L, 1L, null, 20, categoryId, "u2");
        mockMvc.perform(post("/api/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(suspendedClubReq)))
                .andExpect(status().isConflict());

        // Rule: overlapping slot in same venue -> 409
        EventRequest firstReq = new EventRequest(
                "Event 1", "desc", start, end, 1L, 1L, null, 50, categoryId, "u1");
        mockMvc.perform(post("/api/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(firstReq)))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(firstReq)))
                .andExpect(status().isConflict());

        // Feign 404 -> 404
        Request dummyReq = Request.create(Request.HttpMethod.GET, "/api/clubs/99", Map.of(), null, StandardCharsets.UTF_8, new RequestTemplate());
        when(clubClient.findById(99L)).thenThrow(new FeignException.NotFound("Not found", dummyReq, null, null));
        mockMvc.perform(get("/api/events/club/99"))
                .andExpect(status().isNotFound());

        // Feign 503 -> 503
        when(clubClient.findById(98L)).thenThrow(new FeignException.ServiceUnavailable("Down", dummyReq, null, null));
        mockMvc.perform(get("/api/events/club/98"))
                .andExpect(status().isServiceUnavailable());

        // Feign DecodeException -> 502
        when(venueClient.findById(97L)).thenThrow(new DecodeException(200, "Bad JSON", dummyReq));
        mockMvc.perform(get("/api/events/venue/97"))
                .andExpect(status().isBadGateway());
    }
}
