package com.example.registration_service.consumer;

import com.example.registration_service.config.RabbitMQConfig;
import com.example.registration_service.config.RegistrationNotificationProperties;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;

@Service
public class EventConsumer {

    private final RegistrationNotificationProperties notificationProperties;

    public EventConsumer(RegistrationNotificationProperties notificationProperties) {
        this.notificationProperties = notificationProperties;
    }

    @RabbitListener(queues = RabbitMQConfig.EVENT_QUEUE)
    public void recevoirNotification(String message) {
        if (!notificationProperties.isEnabled()) {
            return;
        }
        System.out.println("===========================");
        System.out.println("   " + notificationProperties.getHeader());
        System.out.println("===========================");
        System.out.println(notificationProperties.getPrefix() + " " + message);
        System.out.println("===========================");
    }
}
