package com.example.api_gateway;

import com.example.loadbalancer.ClubLoadBalancerConfig;
import com.example.loadbalancer.EventLoadBalancerConfig;
import com.example.loadbalancer.FeedbackLoadBalancerConfig;
import com.example.loadbalancer.MlLoadBalancerConfig;
import com.example.loadbalancer.RegistrationLoadBalancerConfig;
import com.example.loadbalancer.VenueLoadBalancerConfig;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.loadbalancer.annotation.LoadBalancerClient;
import org.springframework.cloud.loadbalancer.annotation.LoadBalancerClients;

@SpringBootApplication
@EnableDiscoveryClient
@LoadBalancerClients({
		@LoadBalancerClient(name = "event-service", configuration = EventLoadBalancerConfig.class),
		@LoadBalancerClient(name = "club-service", configuration = ClubLoadBalancerConfig.class),
		@LoadBalancerClient(name = "registration-service", configuration = RegistrationLoadBalancerConfig.class),
		@LoadBalancerClient(name = "venue-service", configuration = VenueLoadBalancerConfig.class),
		@LoadBalancerClient(name = "feedback-service", configuration = FeedbackLoadBalancerConfig.class),
		@LoadBalancerClient(name = "ml-service", configuration = MlLoadBalancerConfig.class)
})
public class ApiGatewayApplication {

	public static void main(String[] args) {
		SpringApplication.run(ApiGatewayApplication.class, args);
	}

}
