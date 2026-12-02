package br.com.escalalouvor.security;

import br.com.escalalouvor.common.ApiException;
import java.time.Clock;
import java.time.Duration;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/**
 * Bloqueio temporário por e-mail depois de várias senhas erradas seguidas. Complementa o limite
 * por IP contra tentativas vindas de muitos IPs. E-mails inexistentes também contam, para o
 * bloqueio não revelar quais contas existem.
 */
@Component
public class LoginThrottle {

    private static final int MAX_TRACKED = 10_000;

    private record Failures(int count, long firstAt, long lockedUntil) {
    }

    private final int maxFailures;
    private final Duration lockDuration;
    private final Clock clock;
    private final Map<String, Failures> failures = new ConcurrentHashMap<>();

    public LoginThrottle(@Value("${app.login-throttle.max-failures:5}") int maxFailures,
            @Value("${app.login-throttle.lock:15m}") Duration lockDuration, Clock clock) {
        this.maxFailures = maxFailures;
        this.lockDuration = lockDuration;
        this.clock = clock;
    }

    /** Recusa (429) enquanto o e-mail estiver bloqueado, mesmo com a senha certa. */
    public void checkAllowed(String email) {
        Failures current = failures.get(key(email));
        if (current != null && current.lockedUntil() > clock.millis()) {
            SecurityEvents.warn("login_blocked", "email={}", key(email));
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Muitas tentativas com este e-mail. Aguarde "
                    + lockDuration.toMinutes() + " minutos ou peça um link de nova senha ao líder de louvor.");
        }
    }

    public void recordFailure(String email) {
        long now = clock.millis();
        long window = lockDuration.toMillis();
        Failures updated = failures.compute(key(email), (k, old) -> {
            // Falhas antigas (fora da janela) ou bloqueio vencido recomeçam a contagem.
            boolean fresh = old == null || now - old.firstAt() > window || (old.lockedUntil() != 0 && old.lockedUntil() <= now);
            int count = fresh ? 1 : old.count() + 1;
            long firstAt = fresh ? now : old.firstAt();
            return new Failures(count, firstAt, count >= maxFailures ? now + window : 0);
        });
        if (updated.lockedUntil() != 0 && updated.count() == maxFailures) {
            SecurityEvents.warn("login_locked", "email={} failures={}", key(email), updated.count());
        }
        if (failures.size() > MAX_TRACKED) {
            failures.entrySet().removeIf(e -> now - e.getValue().firstAt() > window && e.getValue().lockedUntil() <= now);
        }
    }

    public void recordSuccess(String email) {
        failures.remove(key(email));
    }

    private static String key(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}
