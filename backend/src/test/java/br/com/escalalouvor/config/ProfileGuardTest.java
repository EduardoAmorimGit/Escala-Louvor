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
        assertThatCode(() -> ProfileGuard.check(env)).doesNotThrowAnyException();
    }
}
