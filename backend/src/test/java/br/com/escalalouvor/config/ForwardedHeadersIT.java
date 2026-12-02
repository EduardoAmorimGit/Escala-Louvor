package br.com.escalalouvor.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

/**
 * Servidor real atrás de um proxy confiável (loopback): o limite de tentativas usa o IP do
 * cliente repassado em X-Forwarded-For, e o HTTPS informado pelo proxy liga o HSTS.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "app.rate-limit.max-requests=2")
@ActiveProfiles("test")
class ForwardedHeadersIT {

    @LocalServerPort
    int port;

    private final HttpClient http = HttpClient.newHttpClient();

    private HttpResponse<String> login(String clientIp) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/auth/login"))
                .header("Content-Type", "application/json")
                .header("X-Forwarded-For", clientIp)
                .header("X-Forwarded-Proto", "https")
                // E-mail diferente a cada chamada: aqui só interessa o limite por IP, não o bloqueio por e-mail.
                .POST(HttpRequest.BodyPublishers.ofString("{\"email\":\"%s@teste.local\",\"password\":\"errada123\"}"
                        .formatted(java.util.UUID.randomUUID())))
                .build();
        return http.send(request, HttpResponse.BodyHandlers.ofString());
    }

    @Test
    void limitePorClienteRealENaoPorProxy() throws Exception {
        assertThat(login("203.0.113.10").statusCode()).isEqualTo(401);
        assertThat(login("203.0.113.10").statusCode()).isEqualTo(401);
        assertThat(login("203.0.113.10").statusCode()).isEqualTo(429);
        // Outro cliente atrás do mesmo proxy não é bloqueado.
        assertThat(login("203.0.113.20").statusCode()).isEqualTo(401);
    }

    @Test
    void ipDaCloudflareNoMeioDaCadeiaNaoViraOCliente() throws Exception {
        // Como chega no Render: cliente, depois o IP da borda da Cloudflare.
        assertThat(login("203.0.113.50, 104.23.211.110").statusCode()).isEqualTo(401);
        // Valor forjado pelo cliente no início da cadeia não muda quem ele é.
        assertThat(login("198.51.100.1, 203.0.113.50, 104.23.209.53").statusCode()).isEqualTo(401);
        assertThat(login("203.0.113.50, 162.158.1.1").statusCode()).isEqualTo(429);
        // Outro usuário atrás da mesma borda da Cloudflare segue livre.
        assertThat(login("203.0.113.51, 104.23.211.110").statusCode()).isEqualTo(401);
    }

    @Test
    void httpsRepassadoPeloProxyLigaHsts() throws Exception {
        HttpResponse<String> response = login("203.0.113.30");
        assertThat(response.headers().firstValue("Strict-Transport-Security")).isPresent();
        assertThat(response.headers().firstValue("Content-Security-Policy")).hasValue("default-src 'none'; frame-ancestors 'none'");
        assertThat(response.headers().firstValue("Referrer-Policy")).hasValue("no-referrer");
        assertThat(response.headers().firstValue("X-Content-Type-Options")).hasValue("nosniff");
    }
}
