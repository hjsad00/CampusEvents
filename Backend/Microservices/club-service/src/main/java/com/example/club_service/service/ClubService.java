package com.example.club_service.service;

import com.example.club_service.model.Club;
import com.example.club_service.model.Membership;
import com.example.club_service.model.ValidationRequest;
import com.example.club_service.repository.ClubRepository;
import com.example.club_service.repository.MembershipRepository;
import com.example.club_service.repository.ValidationRequestRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class ClubService {

    private final ClubRepository clubRepository;
    private final MembershipRepository membershipRepository;
    private final ValidationRequestRepository validationRequestRepository;

    public ClubService(ClubRepository clubRepository,
                       MembershipRepository membershipRepository,
                       ValidationRequestRepository validationRequestRepository) {
        this.clubRepository = clubRepository;
        this.membershipRepository = membershipRepository;
        this.validationRequestRepository = validationRequestRepository;
    }

    @PostConstruct
    public void initData() {
        if (clubRepository.count() == 0) {
            Club c1 = clubRepository.save(new Club(null, "Club Informatique",
                    "Club dédié au développement logiciel, IA et hackathons", "Amine Ben Salah",
                    "TECH", "ACTIVE", "amine-sub-1"));
            Club c2 = clubRepository.save(new Club(null, "Club Robotique",
                    "Conception de robots et compétitions nationales", "Salma Trabelsi",
                    "TECH", "ACTIVE", "salma-sub-2"));

            membershipRepository.save(new Membership(null, c1.getId(), "amine-sub-1", "MANAGER", LocalDateTime.now()));
            membershipRepository.save(new Membership(null, c2.getId(), "salma-sub-2", "MANAGER", LocalDateTime.now()));
            validationRequestRepository.save(new ValidationRequest(null, c1.getId(), "amine-sub-1", "APPROVED", "admin-1", "Validé"));
        }
    }

    // --- Clubs CRUD ---
    public List<Club> findAll() {
        return clubRepository.findAll();
    }

    public Optional<Club> findById(Long id) {
        return clubRepository.findById(id);
    }

    public Club create(Club club) {
        club.setId(null);
        if (club.getStatus() == null || club.getStatus().isBlank()) {
            club.setStatus("ACTIVE");
        }
        if (club.getCategory() == null || club.getCategory().isBlank()) {
            club.setCategory("TECH");
        }
        return clubRepository.save(club);
    }

    public Optional<Club> update(Long id, Club updated) {
        return clubRepository.findById(id).map(existing -> {
            existing.setNom(updated.getNom());
            existing.setDescription(updated.getDescription());
            existing.setResponsable(updated.getResponsable());
            if (updated.getCategory() != null) existing.setCategory(updated.getCategory());
            if (updated.getStatus() != null) existing.setStatus(updated.getStatus());
            if (updated.getOwnerUserId() != null) existing.setOwnerUserId(updated.getOwnerUserId());
            return clubRepository.save(existing);
        });
    }

    public Optional<Club> validateClub(Long id) {
        return clubRepository.findById(id).map(c -> {
            c.validate();
            return clubRepository.save(c);
        });
    }

    public Optional<Club> suspendClub(Long id) {
        return clubRepository.findById(id).map(c -> {
            c.suspend();
            return clubRepository.save(c);
        });
    }

    public boolean delete(Long id) {
        if (!clubRepository.existsById(id)) return false;
        clubRepository.deleteById(id);
        return true;
    }

    // --- Memberships CRUD ---
    public List<Membership> findAllMemberships() {
        return membershipRepository.findAll();
    }

    public List<Membership> findMembershipsByClub(Long clubId) {
        return membershipRepository.findByClubId(clubId);
    }

    public Optional<Membership> findMembershipById(Long id) {
        return membershipRepository.findById(id);
    }

    public Membership createMembership(Membership membership) {
        membership.setId(null);
        if (membership.getJoinedAt() == null) membership.setJoinedAt(LocalDateTime.now());
        if (membership.getRole() == null || membership.getRole().isBlank()) membership.setRole("MEMBER");
        return membershipRepository.save(membership);
    }

    public Optional<Membership> updateMembership(Long id, Membership updated) {
        return membershipRepository.findById(id).map(existing -> {
            existing.setClubId(updated.getClubId());
            existing.setUserId(updated.getUserId());
            if (updated.getRole() != null) existing.setRole(updated.getRole());
            return membershipRepository.save(existing);
        });
    }

    public boolean deleteMembership(Long id) {
        if (!membershipRepository.existsById(id)) return false;
        membershipRepository.deleteById(id);
        return true;
    }

    // --- ValidationRequests CRUD ---
    public List<ValidationRequest> findAllValidations() {
        return validationRequestRepository.findAll();
    }

    public Optional<ValidationRequest> findValidationById(Long id) {
        return validationRequestRepository.findById(id);
    }

    public ValidationRequest createValidation(ValidationRequest req) {
        req.setId(null);
        if (req.getDecision() == null || req.getDecision().isBlank()) req.setDecision("PENDING");
        return validationRequestRepository.save(req);
    }

    public Optional<ValidationRequest> updateValidation(Long id, ValidationRequest updated) {
        return validationRequestRepository.findById(id).map(existing -> {
            existing.setClubId(updated.getClubId());
            existing.setSubmittedBy(updated.getSubmittedBy());
            if (updated.getDecision() != null) existing.setDecision(updated.getDecision());
            existing.setDecidedBy(updated.getDecidedBy());
            existing.setComment(updated.getComment());
            return validationRequestRepository.save(existing);
        });
    }

    public Optional<ValidationRequest> approveValidation(Long id, String adminId) {
        return validationRequestRepository.findById(id).map(req -> {
            req.approve(adminId);
            return validationRequestRepository.save(req);
        });
    }

    public Optional<ValidationRequest> rejectValidation(Long id, String adminId, String comment) {
        return validationRequestRepository.findById(id).map(req -> {
            req.reject(adminId, comment);
            return validationRequestRepository.save(req);
        });
    }

    public boolean deleteValidation(Long id) {
        if (!validationRequestRepository.existsById(id)) return false;
        validationRequestRepository.deleteById(id);
        return true;
    }
}
