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
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final EventClient eventClient;
    private final RegistrationClient registrationClient;
    private final ClubClient clubClient;

    // =========================================================
    // CRÉER UN FEEDBACK
    // =========================================================

    @Transactional
    public FeedbackResponse addFeedback(FeedbackRequest request) {
        log.info("Ajout d'un feedback pour l'événement {} par l'étudiant {}",
                request.getEventId(), request.getStudentId());

        if (feedbackRepository.existsByEventIdAndStudentId(request.getEventId(), request.getStudentId())) {
            throw new FeedbackAlreadyExistsException(request.getEventId(), request.getStudentId());
        }

        // Appels inter-services via OpenFeign (dégradation gracieuse si les autres services ne sont pas disponibles/implémentés)
        EventDTO eventDTO = fetchEvent(request.getEventId());
        ClubDTO clubDTO = (eventDTO != null && eventDTO.getClubId() != null)
                ? fetchClub(eventDTO.getClubId())
                : null;
        String registrationStatus = checkRegistrationService();

        Feedback feedback = Feedback.builder()
                .note(request.getNote())
                .commentaire(request.getCommentaire())
                .dateFeedback(LocalDateTime.now())
                .eventId(request.getEventId())
                .studentId(request.getStudentId())
                .build();

        Feedback saved = feedbackRepository.save(feedback);
        log.info("Feedback enregistré avec l'ID {}", saved.getIdFeedback());

        return toResponse(saved, eventDTO, clubDTO, registrationStatus);
    }

    // =========================================================
    // RÉCUPÉRER TOUS LES FEEDBACKS
    // =========================================================

    @Transactional(readOnly = true)
    public List<FeedbackResponse> getAllFeedbacks() {
        log.info("Récupération de tous les feedbacks");
        return feedbackRepository.findAll()
                .stream()
                .map(this::enrichFeedback)
                .collect(Collectors.toList());
    }

    // =========================================================
    // RÉCUPÉRER UN FEEDBACK PAR ID
    // =========================================================

    @Transactional(readOnly = true)
    public FeedbackResponse getFeedbackById(Long id) {
        log.info("Récupération du feedback avec l'ID {}", id);
        Feedback feedback = feedbackRepository.findById(id)
                .orElseThrow(() -> new FeedbackNotFoundException(id));
        return enrichFeedback(feedback);
    }

    // =========================================================
    // MODIFIER UN FEEDBACK
    // =========================================================

    @Transactional
    public FeedbackResponse updateFeedback(Long id, FeedbackRequest request) {
        log.info("Modification du feedback avec l'ID {}", id);
        Feedback feedback = feedbackRepository.findById(id)
                .orElseThrow(() -> new FeedbackNotFoundException(id));

        feedback.setNote(request.getNote());
        feedback.setCommentaire(request.getCommentaire());

        Feedback updated = feedbackRepository.save(feedback);
        return enrichFeedback(updated);
    }

    // =========================================================
    // SUPPRIMER UN FEEDBACK
    // =========================================================

    @Transactional
    public void deleteFeedback(Long id) {
        log.info("Suppression du feedback avec l'ID {}", id);
        if (!feedbackRepository.existsById(id)) {
            throw new FeedbackNotFoundException(id);
        }
        feedbackRepository.deleteById(id);
        log.info("Feedback {} supprimé avec succès", id);
    }

    // =========================================================
    // RÉCUPÉRER LES FEEDBACKS D'UN ÉVÉNEMENT
    // =========================================================

    @Transactional(readOnly = true)
    public List<FeedbackResponse> getFeedbacksByEventId(Long eventId) {
        log.info("Récupération des feedbacks pour l'événement {}", eventId);
        EventDTO eventDTO = fetchEvent(eventId);
        ClubDTO clubDTO = (eventDTO != null && eventDTO.getClubId() != null)
                ? fetchClub(eventDTO.getClubId())
                : null;
        return feedbackRepository.findByEventId(eventId)
                .stream()
                .map(fb -> toResponse(fb, eventDTO, clubDTO, null))
                .collect(Collectors.toList());
    }

    // =========================================================
    // APPELS DIRECTS OPENFEIGN (SYNCHRONE AVEC GESTION D'ERREURS)
    // =========================================================

    public EventDTO getEventDetails(Long eventId) {
        log.info("Appel OpenFeign synchrone vers event-service pour l'événement {}", eventId);
        return eventClient.getEventById(eventId);
    }

    public ClubDTO getClubDetails(Long clubId) {
        log.info("Appel OpenFeign synchrone vers club-service pour le club {}", clubId);
        return clubClient.getClubById(clubId);
    }

    // =========================================================
    // MÉTHODES UTILITAIRES
    // =========================================================

    private FeedbackResponse enrichFeedback(Feedback feedback) {
        EventDTO eventDTO = fetchEvent(feedback.getEventId());
        ClubDTO clubDTO = (eventDTO != null && eventDTO.getClubId() != null)
                ? fetchClub(eventDTO.getClubId())
                : null;
        return toResponse(feedback, eventDTO, clubDTO, null);
    }

    private EventDTO fetchEvent(Long eventId) {
        try {
            return eventClient.getEventById(eventId);
        } catch (Exception e) {
            log.warn("event-service indisponible pour l'événement {} : {}", eventId, e.getMessage());
            return null;
        }
    }

    private ClubDTO fetchClub(Long clubId) {
        try {
            return clubClient.getClubById(clubId);
        } catch (Exception e) {
            log.warn("club-service indisponible pour le club {} : {}", clubId, e.getMessage());
            return null;
        }
    }

    private String checkRegistrationService() {
        try {
            String response = registrationClient.hello();
            log.info("Réponse registration-service : {}", response);
            return response;
        } catch (Exception e) {
            log.warn("registration-service indisponible : {}", e.getMessage());
            return "registration-service indisponible";
        }
    }

    private FeedbackResponse toResponse(Feedback feedback, EventDTO eventDTO, ClubDTO clubDTO, String registrationStatus) {
        FeedbackResponse response = FeedbackResponse.builder()
                .idFeedback(feedback.getIdFeedback())
                .note(feedback.getNote())
                .commentaire(feedback.getCommentaire())
                .dateFeedback(feedback.getDateFeedback())
                .eventId(feedback.getEventId())
                .studentId(feedback.getStudentId())
                .registrationStatut(registrationStatus)
                .build();

        if (eventDTO != null) {
            response.setEventNom(eventDTO.getNom());
            response.setClubId(eventDTO.getClubId());
        }

        if (clubDTO != null) {
            response.setClubNom(clubDTO.getNom());
        }

        return response;
    }
}
