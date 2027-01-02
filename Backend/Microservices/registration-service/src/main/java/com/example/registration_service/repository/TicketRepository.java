package com.example.registration_service.repository;

import com.example.registration_service.model.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TicketRepository extends JpaRepository<Ticket, Long> {

    Optional<Ticket> findByRegistrationId(Long registrationId);

    Optional<Ticket> findByCode(String code);

    List<Ticket> findByRegistrationIdIn(Collection<Long> registrationIds);
}
