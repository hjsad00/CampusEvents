package com.example.registration_service.repository;

import com.example.registration_service.model.Registration;
import com.example.registration_service.model.RegistrationStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface RegistrationRepository extends JpaRepository<Registration, Long> {

    List<Registration> findByEventId(Long eventId);

    List<Registration> findByUserId(String userId);

    List<Registration> findByEventIdAndUserId(Long eventId, String userId);

    long countByEventIdAndStatus(Long eventId, RegistrationStatus status);

    boolean existsByEventIdAndUserIdAndStatusNot(Long eventId, String userId, RegistrationStatus status);

    Optional<Registration> findFirstByEventIdAndStatusOrderByPositionAscRegisteredAtAscIdAsc(
            Long eventId,
            RegistrationStatus status
    );

    List<Registration> findByEventIdAndStatusOrderByPositionAscRegisteredAtAscIdAsc(
            Long eventId,
            RegistrationStatus status
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Registration r WHERE r.eventId = :eventId")
    List<Registration> findAllByEventIdWithLock(@Param("eventId") Long eventId);
}
