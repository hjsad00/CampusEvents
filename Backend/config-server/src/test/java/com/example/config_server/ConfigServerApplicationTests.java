package com.example.config_server;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
		"eureka.client.enabled=false",
		"spring.cloud.discovery.enabled=false",
		"spring.cloud.config.server.native.search-locations=classpath:/config"
})
class ConfigServerApplicationTests {

	@Test
	void contextLoads() {
	}
}
