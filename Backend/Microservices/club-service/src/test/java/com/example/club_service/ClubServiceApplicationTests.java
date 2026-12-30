package com.example.club_service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ClubServiceApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtAuthenticationConverter jwtAuthenticationConverter;

    private RequestPostProcessor keycloakToken(String... roles) {
        Jwt jwt = Jwt.withTokenValue("mock-token")
                .header("alg", "RS256")
                .subject("test-user")
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(300))
                .claim("realm_access", Map.of("roles", List.of(roles)))
                .build();
        return SecurityMockMvcRequestPostProcessors.authentication(jwtAuthenticationConverter.convert(jwt));
    }

    @Test
    void contextLoads() {
    }

    @Test
    void jwtConverterExtractsRealmAccessRolesWithRolePrefix() {
        Jwt jwt = Jwt.withTokenValue("mock-token")
                .header("alg", "RS256")
                .subject("test-user")
                .claim("realm_access", Map.of("roles", List.of("user", "club_manager", "admin")))
                .build();

        var auth = jwtAuthenticationConverter.convert(jwt);
        assertThat(auth.getAuthorities())
                .extracting("authority")
                .containsExactlyInAnyOrder("ROLE_user", "ROLE_club_manager", "ROLE_admin");
    }

    @Test
    void actuatorHealthIsPublic() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void protectedEndpointsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/clubs"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put("/api/clubs/1/validate"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void userRoleCanReadCreateClubAndMembershipButGets403OnAdminEndpoints() throws Exception {
        mockMvc.perform(get("/api/clubs").with(keycloakToken("user")))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/clubs")
                        .with(keycloakToken("user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nom": "Club Photo",
                                  "description": "Photographie campus",
                                  "responsable": "Yasmine"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nom").value("Club Photo"));

        mockMvc.perform(post("/api/clubs/memberships")
                        .with(keycloakToken("user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "clubId": 1,
                                  "userId": "student-1",
                                  "role": "MEMBER"
                                }
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/clubs/validations")
                        .with(keycloakToken("user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "clubId": 1,
                                  "submittedBy": "student-1"
                                }
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(put("/api/clubs/1/validate").with(keycloakToken("user")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.error").value("Forbidden"));

        mockMvc.perform(put("/api/clubs/1/suspend").with(keycloakToken("club_manager")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(delete("/api/clubs/1").with(keycloakToken("user")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(put("/api/clubs/validations/1/approve").with(keycloakToken("club_manager")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(put("/api/clubs/validations/1/reject").with(keycloakToken("user")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(delete("/api/clubs/validations/1").with(keycloakToken("user")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void clubManagerAndAdminCanUpdateClubAndAdminCanValidate() throws Exception {
        mockMvc.perform(put("/api/clubs/1")
                        .with(keycloakToken("club_manager"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nom": "Club Informatique MAJ",
                                  "description": "Description mise à jour",
                                  "responsable": "Amine Ben Salah",
                                  "category": "TECH"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nom").value("Club Informatique MAJ"));

        mockMvc.perform(put("/api/clubs/1/validate").with(keycloakToken("admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        mockMvc.perform(put("/api/clubs/validations/1/approve").with(keycloakToken("admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.decision").value("APPROVED"));
    }

    @Test
    void validationErrorsAndNotFoundReturnUniformJson() throws Exception {
        mockMvc.perform(post("/api/clubs")
                        .with(keycloakToken("user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nom": "",
                                  "description": "",
                                  "responsable": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Validation Error"))
                .andExpect(jsonPath("$.fieldErrors.nom").exists())
                .andExpect(jsonPath("$.fieldErrors.description").exists())
                .andExpect(jsonPath("$.fieldErrors.responsable").exists());

        mockMvc.perform(post("/api/clubs/memberships")
                        .with(keycloakToken("user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "userId": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.clubId").exists())
                .andExpect(jsonPath("$.fieldErrors.userId").exists());

        mockMvc.perform(post("/api/clubs/validations")
                        .with(keycloakToken("user"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "submittedBy": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.clubId").exists())
                .andExpect(jsonPath("$.fieldErrors.submittedBy").exists());

        mockMvc.perform(get("/api/clubs/99999").with(keycloakToken("user")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").exists());
    }
}
