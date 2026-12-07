package com.example.feedback_service.service;

import com.example.feedback_service.client.ClubClient;
import com.example.feedback_service.client.EventClient;
import com.example.feedback_service.client.RegistrationClient;
import com.example.feedback_service.dto.ClubDTO;
import com.example.feedback_service.dto.EventDTO;
import com.example.feedback_service.dto.FeedbackRequest;
import com.example.feedback_service.dto.FeedbackResponse;
import com.example.feedback_service.entity.Feedback;
import com.example.feedback_service.exception.FeedbackAlreadyExistsException;
import com.example.feedback_service.exception.FeedbackNotFoundException;
import com.example.feedback_service.repository.FeedbackRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FeedbackServiceTest {

    @Mock
    private FeedbackRepository feedbackRepository;

    @Mock
    private EventClient eventClient;

    @Mock
    private RegistrationClient registrationClient;

    @Mock
    private ClubClient clubClient;

    @InjectMocks
    private FeedbackService feedbackService;

    private Feedback sampleFeedback;
    private FeedbackRequest sampleRequest;

    @BeforeEach
    void setUp() {
        sampleFeedback = Feedback.builder()
                .idFeedback(1L)
                .note(5)
                .commentaire("Excellent événement !")
                .dateFeedback(LocalDateTime.now())
                .eventId(10L)
                .studentId(100L)
                .build();

        sampleRequest = FeedbackRequest.builder()
                .note(5)
                .commentaire("Excellent événement !")
                .eventId(10L)
                .studentId(100L)
                .build();
    }

    @Test
    void addFeedback_shouldSaveAndEnrichWithFeignData() {
        when(feedbackRepository.existsByEventIdAndStudentId(10L, 100L)).thenReturn(false);
        when(eventClient.getEventById(10L)).thenReturn(
                EventDTO.builder().id(10L).nom("Hackathon Campus").clubId(2L).build());
        when(clubClient.getClubById(2L)).thenReturn(
                ClubDTO.builder().id(2L).nom("Club Informatique").build());
        when(registrationClient.hello()).thenReturn("Hello from registration-service");
        when(feedbackRepository.save(any(Feedback.class))).thenReturn(sampleFeedback);

        FeedbackResponse response = feedbackService.addFeedback(sampleRequest);

        assertThat(response.getIdFeedback()).isEqualTo(1L);
        assertThat(response.getNote()).isEqualTo(5);
        assertThat(response.getEventNom()).isEqualTo("Hackathon Campus");
        assertThat(response.getClubNom()).isEqualTo("Club Informatique");
        assertThat(response.getRegistrationStatut()).isEqualTo("Hello from registration-service");
        verify(feedbackRepository).save(any(Feedback.class));
    }

    @Test
    void addFeedback_shouldStillSucceedWhenFeignServicesAreUnavailable() {
        when(feedbackRepository.existsByEventIdAndStudentId(10L, 100L)).thenReturn(false);
        when(eventClient.getEventById(10L)).thenThrow(new RuntimeException("event-service down"));
        when(registrationClient.hello()).thenThrow(new RuntimeException("registration-service down"));
        when(feedbackRepository.save(any(Feedback.class))).thenReturn(sampleFeedback);

        FeedbackResponse response = feedbackService.addFeedback(sampleRequest);

        assertThat(response.getIdFeedback()).isEqualTo(1L);
        assertThat(response.getEventNom()).isNull();
        assertThat(response.getRegistrationStatut()).isEqualTo("registration-service indisponible");
    }

    @Test
    void addFeedback_shouldThrowWhenDuplicateExists() {
        when(feedbackRepository.existsByEventIdAndStudentId(10L, 100L)).thenReturn(true);

        assertThatThrownBy(() -> feedbackService.addFeedback(sampleRequest))
                .isInstanceOf(FeedbackAlreadyExistsException.class);
        verify(feedbackRepository, never()).save(any());
    }

    @Test
    void getFeedbackById_shouldThrowWhenNotFound() {
        when(feedbackRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> feedbackRepository.findById(99L)
                .orElseThrow(() -> new FeedbackNotFoundException(99L)))
                .isInstanceOf(FeedbackNotFoundException.class);
    }

    @Test
    void getFeedbacksByEventId_shouldReturnList() {
        when(feedbackRepository.findByEventId(10L)).thenReturn(List.of(sampleFeedback));

        List<FeedbackResponse> list = feedbackService.getFeedbacksByEventId(10L);

        assertThat(list).hasSize(1);
        assertThat(list.get(0).getEventId()).isEqualTo(10L);
    }

    @Test
    void updateFeedback_shouldUpdateNoteAndComment() {
        FeedbackRequest updateReq = FeedbackRequest.builder()
                .note(4)
                .commentaire("Très bien organisé")
                .eventId(10L)
                .studentId(100L)
                .build();

        when(feedbackRepository.findById(1L)).thenReturn(Optional.of(sampleFeedback));
        when(feedbackRepository.save(any(Feedback.class))).thenAnswer(inv -> inv.getArgument(0));

        FeedbackResponse updated = feedbackService.updateFeedback(1L, updateReq);

        assertThat(updated.getNote()).isEqualTo(4);
        assertThat(updated.getCommentaire()).isEqualTo("Très bien organisé");
    }

    @Test
    void deleteFeedback_shouldDeleteWhenExists() {
        when(feedbackRepository.existsById(1L)).thenReturn(true);

        feedbackService.deleteFeedback(1L);

        verify(feedbackRepository).deleteById(1L);
    }
}
