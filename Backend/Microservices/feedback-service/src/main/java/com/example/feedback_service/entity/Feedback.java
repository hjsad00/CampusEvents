package com.example.feedback_service.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "feedbacks")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Feedback {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long idFeedback;

    @Min(value = 1, message = "La note doit être au minimum 1")
    @Max(value = 5, message = "La note doit être au maximum 5")
    @NotNull(message = "La note est obligatoire")
    @Column(nullable = false)
    private Integer note;

    @NotBlank(message = "Le commentaire ne peut pas être vide")
    @Size(max = 1000, message = "Le commentaire ne peut pas dépasser 1000 caractères")
    @Column(nullable = false, length = 1000)
    private String commentaire;

    @Column(nullable = false)
    private LocalDateTime dateFeedback;

    @NotNull(message = "L'identifiant de l'événement est obligatoire")
    @Column(nullable = false)
    private Long eventId;

    @NotNull(message = "L'identifiant de l'étudiant est obligatoire")
    @Column(nullable = false)
    private Long studentId;

    @PrePersist
    public void prePersist() {
        if (this.dateFeedback == null) {
            this.dateFeedback = LocalDateTime.now();
        }
    }
}
