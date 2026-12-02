package br.com.escalalouvor.config;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

class ProfileGuardTest {

    @Test
    void semPerfilNaoSobe() {
        assertThatThrownBy(() -> ProfileGuard.check(new MockEnvironment()))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("SPRING_PROFILES_ACTIVE");
    }

    @Test
    void devEProdJuntosNaoSobem() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("dev", "prod");
        assertThatThrownBy(() -> ProfileGuard.check(env)).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void perfilConhecidoSobe() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("prod");
        ProfileGuard.REQUIRED_IN_PROD.keySet().forEach(key -> env.setProperty(key, "valor"));
        assertThatCode(() -> ProfileGuard.check(env)).doesNotThrowAnyException();
    }

    @Test
    void producaoListaVariaveisQueFaltam() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("prod");
        env.setProperty("spring.datasource.url", "${DB_URL}");
        env.setProperty("spring.datasource.username", "escala");
        assertThatThrownBy(() -> ProfileGuard.check(env))
                .hasMessageContaining("DB_URL")
                .hasMessageContaining("DB_PASSWORD")
                .hasMessageContaining("JWT_SECRET")
                .hasMessageNotContaining("DB_USERNAME");
    }
}
