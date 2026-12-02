package br.com.escalalouvor.config;

import br.com.escalalouvor.common.ApiError;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

/**
 * Limita tentativas de login, cadastro, consulta de convite, nova senha e troca de senha por endereço IP (janela deslizante),
 * dificultando a adivinhação de senhas e de códigos de convite.
 * Atrás de um proxy reverso, configure o servidor para repassar o IP real do cliente.
 */
public class RateLimitFilter extends OncePerRequestFilter {

    private final int maxRequests;
    private final Duration window;
    private final Clock clock;
    private final ObjectMapper objectMapper;
    private final int maxTrackedClients;
    private final Map<String, Deque<Long>> hits = new ConcurrentHashMap<>();

    public RateLimitFilter(int maxRequests, Duration window, Clock clock, ObjectMapper objectMapper) {
        this(maxRequests, window, clock, objectMapper, 10_000);
    }

    RateLimitFilter(int maxRequests, Duration window, Clock clock, ObjectMapper objectMapper, int maxTrackedClients) {
        this.maxRequests = maxRequests;
        this.window = window;
        this.clock = clock;
        this.objectMapper = objectMapper;
        this.maxTrackedClients = maxTrackedClients;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        String method = request.getMethod();
        boolean auth = "POST".equals(method) && (path.equals("/api/auth/login") || path.equals("/api/auth/register"));
        boolean invite = "GET".equals(method) && path.startsWith("/api/public/invites/");
        boolean reset = path.startsWith("/api/public/password-reset");
        // Com uma sessão roubada, a senha atual não pode ser adivinhada sem limite.
        boolean change = "PUT".equals(method) && path.equals("/api/auth/password");
        return !(auth || invite || reset || change);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long now = clock.millis();
        long cutoff = now - window.toMillis();
        Deque<Long> times = hits.computeIfAbsent(request.getRemoteAddr(), k -> new ArrayDeque<>());
        boolean allowed;
        synchronized (times) {
            while (!times.isEmpty() && times.peekFirst() < cutoff) {
                times.pollFirst();
            }
            allowed = times.size() < maxRequests;
            if (allowed) {
                times.addLast(now);
            }
        }
        if (hits.size() > maxTrackedClients) {
            forgetIdleClients(cutoff);
        }
        if (!allowed) {
            br.com.escalalouvor.security.SecurityEvents.warn("rate_limited", "path={}", request.getRequestURI());
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding("UTF-8");
            response.setHeader("Retry-After", String.valueOf(window.toSeconds()));
            objectMapper.writeValue(response.getOutputStream(), ApiError.of(HttpStatus.TOO_MANY_REQUESTS,
                    "Muitas tentativas. Aguarde um minuto e tente novamente."));
            return;
        }
        chain.doFilter(request, response);
    }

    /** Esquece IPs sem tentativa dentro da janela: muitos IPs diferentes não esgotam a memória. */
    private void forgetIdleClients(long cutoff) {
        hits.entrySet().removeIf(entry -> {
            Deque<Long> times = entry.getValue();
            synchronized (times) {
                Long last = times.peekLast();
                return last == null || last < cutoff;
            }
        });
    }

    int trackedClients() {
        return hits.size();
    }
}
