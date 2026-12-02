package br.com.escalalouvor.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

class JwtConfigTest {

    @Test
    void producaoSemSegredoNaoSobe() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("prod");
        assertThatThrownBy(() -> JwtConfig.resolveSecret("", env)).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void semPerfilSemSegredoNaoSobe() {
        assertThatThrownBy(() -> JwtConfig.resolveSecret(" ", new MockEnvironment()))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void desenvolvimentoSemSegredoUsaChaveAleatoria() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("dev");
        assertThat(JwtConfig.resolveSecret("", env)).hasSize(32);
    }

    @Test
    void segredoCurtoNaoSobe() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("dev");
        assertThatThrownBy(() -> JwtConfig.resolveSecret("curto", env)).isInstanceOf(IllegalStateException.class);
    }
}
