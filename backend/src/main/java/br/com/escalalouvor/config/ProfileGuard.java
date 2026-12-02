package br.com.escalalouvor.config;

import java.util.Arrays;
import java.util.List;
import org.springframework.boot.context.event.ApplicationEnvironmentPreparedEvent;
import org.springframework.context.ApplicationListener;
import org.springframework.core.env.Environment;

/**
 * Recusa iniciar sem um perfil explícito (dev, test ou prod). Assim um deploy que esquece
 * SPRING_PROFILES_ACTIVE=prod falha na hora, em vez de subir com padrões de desenvolvimento.
 */
public class ProfileGuard implements ApplicationListener<ApplicationEnvironmentPreparedEvent> {

    static final List<String> KNOWN = List.of("dev", "test", "prod");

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
    }
}
