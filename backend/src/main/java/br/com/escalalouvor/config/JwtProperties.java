package br.com.escalalouvor.config;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "auth.jwt")
public record JwtProperties(String secret, String issuer, Duration accessTokenTtl) {

    public JwtProperties {
        if (secret == null) {
            secret = "";
        }
        if (issuer == null || issuer.isBlank()) {
            issuer = "escala-louvor";
        }
        if (accessTokenTtl == null) {
            accessTokenTtl = Duration.ofHours(12);
        }
    }
}
