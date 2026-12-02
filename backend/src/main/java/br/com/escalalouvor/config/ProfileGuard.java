package br.com.escalalouvor.config;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.boot.context.event.ApplicationEnvironmentPreparedEvent;
import org.springframework.context.ApplicationListener;
import org.springframework.core.env.Environment;

/**
 * Recusa iniciar sem um perfil explícito (dev, test ou prod). Assim um deploy que esquece
 * SPRING_PROFILES_ACTIVE=prod falha na hora, em vez de subir com padrões de desenvolvimento.
 */
public class ProfileGuard implements ApplicationListener<ApplicationEnvironmentPreparedEvent> {

    static final List<String> KNOWN = List.of("dev", "test", "prod");

    /** Configurações obrigatórias em produção e a variável de ambiente de cada uma. */
    static final Map<String, String> REQUIRED_IN_PROD = new LinkedHashMap<>();

    static {
        REQUIRED_IN_PROD.put("spring.datasource.url", "DB_URL");
        REQUIRED_IN_PROD.put("spring.datasource.username", "DB_USERNAME");
        REQUIRED_IN_PROD.put("spring.datasource.password", "DB_PASSWORD");
        REQUIRED_IN_PROD.put("auth.jwt.secret", "JWT_SECRET");
        REQUIRED_IN_PROD.put("app.cors.allowed-origins", "CORS_ALLOWED_ORIGINS");
    }

    @Override
    public void onApplicationEvent(ApplicationEnvironmentPreparedEvent event) {
        check(event.getEnvironment());
    }

    static void check(Environment environment) {
        List<String> active = Arrays.stream(environment.getActiveProfiles()).filter(KNOWN::contains).toList();
        if (active.size() != 1) {
            throw new IllegalStateException("Defina exatamente um perfil: SPRING_PROFILES_ACTIVE=prod em produção "
                    + "ou dev em desenvolvimento. Perfis ativos: " + Arrays.toString(environment.getActiveProfiles()));
        }
        if (active.get(0).equals("prod")) {
            List<String> missing = REQUIRED_IN_PROD.entrySet().stream()
                    .filter(e -> isMissing(environment, e.getKey()))
                    .map(Map.Entry::getValue)
                    .toList();
            if (!missing.isEmpty()) {
                throw new IllegalStateException("Variáveis obrigatórias em produção não definidas: " + missing);
            }
        }
    }

    private static boolean isMissing(Environment environment, String key) {
        try {
            String value = environment.getProperty(key);
            return value == null || value.isBlank() || value.contains("${");
        } catch (IllegalArgumentException unresolved) {
            return true;
        }
    }
}
