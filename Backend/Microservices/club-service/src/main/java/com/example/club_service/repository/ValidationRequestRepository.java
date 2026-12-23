package com.example.club_service.repository;

import com.example.club_service.model.ValidationRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ValidationRequestRepository extends JpaRepository<ValidationRequest, Long> {
    List<ValidationRequest> findByClubId(Long clubId);
}
