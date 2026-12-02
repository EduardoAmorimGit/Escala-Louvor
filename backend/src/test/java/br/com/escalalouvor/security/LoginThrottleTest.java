package br.com.escalalouvor.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.escalalouvor.common.ApiException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.Test;

class LoginThrottleTest {

    private final AtomicLong now = new AtomicLong(1_000_000);
    private final Clock clock = new Clock() {
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return Instant.ofEpochMilli(now.get()); }
    };
    private final LoginThrottle throttle = new LoginThrottle(3, Duration.ofMinutes(15), clock);

    @Test
    void bloqueiaEmailDepoisDeFalhasSeguidasEMaiusculasNaoEscapam() {
        throttle.recordFailure("ana@x.com");
        throttle.recordFailure("ANA@x.com");
        assertThatCode(() -> throttle.checkAllowed("ana@x.com")).doesNotThrowAnyException();
        throttle.recordFailure(" ana@x.com ");
        assertThatThrownBy(() -> throttle.checkAllowed("Ana@X.com"))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus().value()).isEqualTo(429));
        // Outro e-mail segue livre.
        assertThatCode(() -> throttle.checkAllowed("bia@x.com")).doesNotThrowAnyException();
    }

    @Test
    void bloqueioExpiraEAcertoZeraContagem() {
        for (int i = 0; i < 3; i++) {
            throttle.recordFailure("caio@x.com");
        }
        now.addAndGet(Duration.ofMinutes(16).toMillis());
        assertThatCode(() -> throttle.checkAllowed("caio@x.com")).doesNotThrowAnyException();

        throttle.recordFailure("dani@x.com");
        throttle.recordFailure("dani@x.com");
        throttle.recordSuccess("dani@x.com");
        throttle.recordFailure("dani@x.com");
        assertThatCode(() -> throttle.checkAllowed("dani@x.com")).doesNotThrowAnyException();
    }

    @Test
    void logNaoAceitaQuebraDeLinha() {
        assertThat(SecurityEvents.sanitize("a@x.com\r\nevent=login_ok")).doesNotContain("\n").doesNotContain("\r");
    }
}
