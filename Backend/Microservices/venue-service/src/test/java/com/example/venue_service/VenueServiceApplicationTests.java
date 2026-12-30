package com.example.venue_service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class VenueServiceApplicationTests {

	@Autowired
	private MockMvc mockMvc;

	@Test
	void contextLoads() {
	}

	@Test
	void unauthenticatedRequestReturns401() throws Exception {
		mockMvc.perform(get("/api/venues"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void standardUserGets403OnPostVenue() throws Exception {
		mockMvc.perform(post("/api/venues")
						.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_user")))
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"name\":\"Salle Test\",\"type\":\"SALLE\",\"capacity\":40,\"buildingId\":1}"))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.status").value(403));
	}

	@Test
	void adminCanCreateVenueAndInvalidPayloadReturns400() throws Exception {
		mockMvc.perform(post("/api/venues")
						.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_admin")))
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"name\":\"Salle Audit\",\"type\":\"SALLE\",\"capacity\":50,\"buildingId\":1}"))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.name").value("Salle Audit"));

		mockMvc.perform(post("/api/venues")
						.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_admin")))
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"name\":\"\",\"type\":\"\",\"capacity\":0}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.fieldErrors.name").exists());
	}
}
