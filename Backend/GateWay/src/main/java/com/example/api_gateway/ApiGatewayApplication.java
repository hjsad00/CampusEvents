package com.example.api_gateway;

import com.example.loadbalancer.ClubLoadBalancerConfig;
import com.example.loadbalancer.EventLoadBalancerConfig;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.loadbalancer.annotation.LoadBalancerClient;
import org.springframework.cloud.loadbalancer.annotation.LoadBalancerClients;

@SpringBootApplication
@EnableDiscoveryClient
@LoadBalancerClients({
		@LoadBalancerClient(name = "event-service", configuration = EventLoadBalancerConfig.class),
		@LoadBalancerClient(name = "club-service", configuration = ClubLoadBalancerConfig.class)
})
public class ApiGatewayApplication {

	public static void main(String[] args) {
		SpringApplication.run(ApiGatewayApplication.class, args);
	}

}
