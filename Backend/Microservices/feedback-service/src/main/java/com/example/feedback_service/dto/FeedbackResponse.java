package com.example.feedback_service.dto;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FeedbackResponse {

    private Long idFeedback;
    private Integer note;
    private String commentaire;
    private LocalDateTime dateFeedback;
    private Long eventId;
    private Long studentId;

    // Informations enrichies depuis les autres microservices (via OpenFeign)
    private String eventNom;
    private Long clubId;
    private String clubNom;
    private String registrationStatut;
}
