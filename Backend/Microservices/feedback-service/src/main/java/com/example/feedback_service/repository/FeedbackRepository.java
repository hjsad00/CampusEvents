package com.example.feedback_service.repository;

import com.example.feedback_service.entity.Feedback;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FeedbackRepository extends JpaRepository<Feedback, Long> {

    /**
     * Récupère tous les feedbacks associés à un événement donné.
     *
     * @param eventId l'identifiant de l'événement
     * @return la liste des feedbacks pour cet événement
     */
    List<Feedback> findByEventId(Long eventId);

    /**
     * Récupère tous les feedbacks soumis par un étudiant donné.
     *
     * @param studentId l'identifiant de l'étudiant
     * @return la liste des feedbacks de cet étudiant
     */
    List<Feedback> findByStudentId(Long studentId);

    /**
     * Vérifie si un étudiant a déjà soumis un feedback pour un événement donné.
     *
     * @param eventId   l'identifiant de l'événement
     * @param studentId l'identifiant de l'étudiant
     * @return true si un feedback existe déjà
     */
    boolean existsByEventIdAndStudentId(Long eventId, Long studentId);
}
