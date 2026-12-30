package com.example.feedback_service.controller;

import com.example.feedback_service.dto.FeedbackRequest;
import com.example.feedback_service.dto.FeedbackResponse;
import com.example.feedback_service.exception.FeedbackNotFoundException;
import com.example.feedback_service.service.FeedbackService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.example.feedback_service.config.SecurityConfig;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(FeedbackController.class)
@Import(SecurityConfig.class)
class FeedbackControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private FeedbackService feedbackService;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    @WithMockUser(roles = "user")
    void addFeedback_shouldReturn201WhenValid() throws Exception {
        FeedbackRequest req = FeedbackRequest.builder()
                .note(5)
                .commentaire("Super atelier !")
                .eventId(1L)
                .studentId(2L)
                .build();

        FeedbackResponse res = FeedbackResponse.builder()
                .idFeedback(1L)
                .note(5)
                .commentaire("Super atelier !")
                .dateFeedback(LocalDateTime.now())
                .eventId(1L)
                .studentId(2L)
                .build();

        when(feedbackService.addFeedback(any(FeedbackRequest.class))).thenReturn(res);

        mockMvc.perform(post("/api/feedbacks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.idFeedback").value(1L))
                .andExpect(jsonPath("$.note").value(5));
    }

    @Test
    @WithMockUser(roles = "user")
    void addFeedback_shouldReturn400WhenNoteOutOfRange() throws Exception {
        FeedbackRequest invalid = FeedbackRequest.builder()
                .note(6)
                .commentaire("Note invalide")
                .eventId(1L)
                .studentId(2L)
                .build();

        mockMvc.perform(post("/api/feedbacks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details.note").exists());
    }

    @Test
    @WithMockUser(roles = "user")
    void getAllFeedbacks_shouldReturn200() throws Exception {
        FeedbackResponse res = FeedbackResponse.builder()
                .idFeedback(1L)
                .note(4)
                .commentaire("Très bien")
                .eventId(1L)
                .studentId(2L)
                .build();
        when(feedbackService.getAllFeedbacks()).thenReturn(List.of(res));

        mockMvc.perform(get("/api/feedbacks"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].idFeedback").value(1L));
    }

    @Test
    void getAllFeedbacks_shouldReturn401WhenUnauthenticated() throws Exception {
        mockMvc.perform(get("/api/feedbacks"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "user")
    void getFeedbackById_shouldReturn404WhenNotFound() throws Exception {
        when(feedbackService.getFeedbackById(99L)).thenThrow(new FeedbackNotFoundException(99L));

        mockMvc.perform(get("/api/feedbacks/99"))
                .andExpect(status().isNotFound());
    }

    @Test
    @WithMockUser(roles = "user")
    void updateFeedback_shouldReturn200() throws Exception {
        FeedbackRequest req = FeedbackRequest.builder()
                .note(3)
                .commentaire("Correct")
                .eventId(1L)
                .studentId(2L)
                .build();

        FeedbackResponse res = FeedbackResponse.builder()
                .idFeedback(1L)
                .note(3)
                .commentaire("Correct")
                .eventId(1L)
                .studentId(2L)
                .build();

        when(feedbackService.updateFeedback(eq(1L), any(FeedbackRequest.class))).thenReturn(res);

        mockMvc.perform(put("/api/feedbacks/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.note").value(3));
    }

    @Test
    @WithMockUser(roles = "admin")
    void deleteFeedback_shouldReturn204() throws Exception {
        doNothing().when(feedbackService).deleteFeedback(1L);

        mockMvc.perform(delete("/api/feedbacks/1"))
                .andExpect(status().isNoContent());
    }

    @Test
    @WithMockUser(roles = "user")
    void deleteFeedback_shouldReturn403WhenUserRole() throws Exception {
        mockMvc.perform(delete("/api/feedbacks/1"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "user")
    void getFeedbacksByEvent_shouldReturn200() throws Exception {
        FeedbackResponse res = FeedbackResponse.builder()
                .idFeedback(1L)
                .note(5)
                .commentaire("Top")
                .eventId(10L)
                .studentId(2L)
                .build();
        when(feedbackService.getFeedbacksByEventId(10L)).thenReturn(List.of(res));

        mockMvc.perform(get("/api/feedbacks/event/10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].eventId").value(10L));
    }
}
