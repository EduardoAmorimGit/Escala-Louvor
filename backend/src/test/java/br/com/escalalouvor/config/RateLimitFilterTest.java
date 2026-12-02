package br.com.escalalouvor.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import tools.jackson.databind.json.JsonMapper;

class RateLimitFilterTest {

    private final RateLimitFilter filter = new RateLimitFilter(3, Duration.ofMinutes(1),
            Clock.fixed(Instant.parse("2027-01-01T12:00:00Z"), ZoneOffset.UTC), JsonMapper.builder().build());

    private int login(String ip) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/auth/login");
        request.setRemoteAddr(ip);
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        return response.getStatus();
    }

    @Test
    void bloqueiaDepoisDoLimitePorIp() throws Exception {
        assertThat(login("10.0.0.1")).isEqualTo(200);
        assertThat(login("10.0.0.1")).isEqualTo(200);
        assertThat(login("10.0.0.1")).isEqualTo(200);
        assertThat(login("10.0.0.1")).isEqualTo(429);
        // Outro IP não é afetado.
        assertThat(login("10.0.0.2")).isEqualTo(200);
    }

    @Test
    void naoLimitaOutrasRotas() throws Exception {
        for (int i = 0; i < 10; i++) {
            MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/admin/dashboard");
            MockHttpServletResponse response = new MockHttpServletResponse();
            filter.doFilter(request, response, new MockFilterChain());
            assertThat(response.getStatus()).isEqualTo(200);
        }
    }

    @Test
    void esqueceIpsSemTentativaRecente() throws Exception {
        java.util.concurrent.atomic.AtomicLong now = new java.util.concurrent.atomic.AtomicLong(0);
        Clock moving = new Clock() {
            @Override public java.time.ZoneId getZone() { return ZoneOffset.UTC; }
            @Override public Clock withZone(java.time.ZoneId zone) { return this; }
            @Override public Instant instant() { return Instant.ofEpochMilli(now.get()); }
        };
        RateLimitFilter small = new RateLimitFilter(3, Duration.ofMinutes(1), moving, JsonMapper.builder().build(), 5);
        for (int i = 0; i < 6; i++) {
            MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/auth/login");
            request.setRemoteAddr("10.1.0." + i);
            small.doFilter(request, new MockHttpServletResponse(), new MockFilterChain());
        }
        now.addAndGet(Duration.ofMinutes(2).toMillis());
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/auth/login");
        request.setRemoteAddr("10.2.0.1");
        small.doFilter(request, new MockHttpServletResponse(), new MockFilterChain());
        assertThat(small.trackedClients()).isEqualTo(1);
    }
}
