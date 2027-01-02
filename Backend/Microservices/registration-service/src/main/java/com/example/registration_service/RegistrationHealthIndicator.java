package com.example.registration_service;

import com.example.registration_service.repository.RegistrationRepository;
import com.example.registration_service.repository.TicketRepository;
import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.stereotype.Component;

@Component("registration")
public class RegistrationHealthIndicator implements HealthIndicator {

    private final RegistrationRepository registrationRepository;
    private final TicketRepository ticketRepository;

    public RegistrationHealthIndicator(RegistrationRepository registrationRepository,
                                       TicketRepository ticketRepository) {
        this.registrationRepository = registrationRepository;
        this.ticketRepository = ticketRepository;
    }

    @Override
    public Health health() {
        try {
            long registrationsCount = registrationRepository.count();
            long ticketsCount = ticketRepository.count();
            return Health.up()
                    .withDetail("service", "registration-service")
                    .withDetail("status", "Service d'inscription opérationnel")
                    .withDetail("registrationsCount", registrationsCount)
                    .withDetail("ticketsCount", ticketsCount)
                    .withDetail("eventClient", "event-service")
                    .build();
        } catch (Exception e) {
            return Health.down()
                    .withDetail("service", "registration-service")
                    .withDetail("status", "Base des inscriptions inaccessible")
                    .withException(e)
                    .build();
        }
    }
}
