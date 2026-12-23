package com.example.club_service.repository;

import com.example.club_service.model.Membership;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MembershipRepository extends JpaRepository<Membership, Long> {
    List<Membership> findByClubId(Long clubId);
}
