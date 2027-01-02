package com.example.registration_service.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.OAuthFlow;
import io.swagger.v3.oas.models.security.OAuthFlows;
import io.swagger.v3.oas.models.security.Scopes;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    private static final String OAUTH2_SCHEME_NAME = "keycloak";
    private static final String BEARER_SCHEME_NAME = "bearerAuth";
    private static final String TOKEN_URL = "http://localhost:8080/realms/CampusEvents/protocol/openid-connect/token";

    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Registration Service API")
                        .version("1.0.0")
                        .description("Microservice de gestion des inscriptions aux événements et des billets QR"))
                .addSecurityItem(new SecurityRequirement()
                        .addList(BEARER_SCHEME_NAME)
                        .addList(OAUTH2_SCHEME_NAME))
                .components(new Components()
                        .addSecuritySchemes(
                                BEARER_SCHEME_NAME,
                                new SecurityScheme()
                                        .name(BEARER_SCHEME_NAME)
                                        .type(SecurityScheme.Type.HTTP)
                                        .scheme("bearer")
                                        .bearerFormat("JWT")
                        )
                        .addSecuritySchemes(
                                OAUTH2_SCHEME_NAME,
                                new SecurityScheme()
                                        .name(OAUTH2_SCHEME_NAME)
                                        .type(SecurityScheme.Type.OAUTH2)
                                        .flows(new OAuthFlows()
                                                .password(new OAuthFlow()
                                                        .tokenUrl(TOKEN_URL)
                                                        .scopes(new Scopes().addString("openid", "OpenID Connect scope")))
                                                .clientCredentials(new OAuthFlow()
                                                        .tokenUrl(TOKEN_URL)
                                                        .scopes(new Scopes().addString("openid", "OpenID Connect scope"))))
                        ));
    }
}
