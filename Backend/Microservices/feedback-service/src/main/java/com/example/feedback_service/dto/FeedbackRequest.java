package com.example.feedback_service.dto;

import jakarta.validation.constraints.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FeedbackRequest {

    @Min(value = 1, message = "La note doit être au minimum 1")
    @Max(value = 5, message = "La note doit être au maximum 5")
    @NotNull(message = "La note est obligatoire")
    private Integer note;

    @NotBlank(message = "Le commentaire ne peut pas être vide")
    @Size(max = 1000, message = "Le commentaire ne peut pas dépasser 1000 caractères")
    private String commentaire;

    @NotNull(message = "L'identifiant de l'événement est obligatoire")
    private Long eventId;

    @NotNull(message = "L'identifiant de l'étudiant est obligatoire")
    private Long studentId;
}
