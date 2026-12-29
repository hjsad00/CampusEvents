package com.example.registration_service.consumer;

import com.example.registration_service.config.RabbitMQConfig;
import com.example.registration_service.config.RegistrationNotificationProperties;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.context.config.annotation.RefreshScope;
import org.springframework.stereotype.Service;

@Service
@RefreshScope
public class EventConsumer {

    private final RegistrationNotificationProperties notificationProperties;

    @Value("${campusevents.notification.header:NOUVELLE NOTIFICATION}")
    private String header;

    public EventConsumer(RegistrationNotificationProperties notificationProperties) {
        this.notificationProperties = notificationProperties;
    }

    @RabbitListener(queues = RabbitMQConfig.EVENT_QUEUE)
    public void recevoirNotification(String message) {
        if (!notificationProperties.isEnabled()) {
            return;
        }
        System.out.println("===========================");
        System.out.println("   " + header);
        System.out.println("===========================");
        System.out.println(notificationProperties.getPrefix() + " " + message);
        System.out.println("===========================");
    }
}
