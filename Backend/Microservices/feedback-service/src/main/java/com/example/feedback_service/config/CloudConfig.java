package com.example.feedback_service.config;

import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.context.annotation.Configuration;

/**
 * Active la découverte Eureka et les clients OpenFeign.
 */
@Configuration
@EnableDiscoveryClient
@EnableFeignClients(basePackages = "com.example.feedback_service.client")
public class CloudConfig {
}
