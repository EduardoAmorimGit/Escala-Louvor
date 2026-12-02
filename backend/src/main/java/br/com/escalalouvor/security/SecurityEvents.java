package br.com.escalalouvor.security;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * Trilha de auditoria de segurança: eventos de acesso e de contas em um logger próprio
 * ("SECURITY_AUDIT"), com o IP de origem. Nunca registra senhas nem códigos.
 */
public final class SecurityEvents {

    private static final Logger log = LoggerFactory.getLogger("SECURITY_AUDIT");

    private SecurityEvents() {
    }

    public static void info(String event, String details, Object... args) {
        if (log.isInfoEnabled()) {
            log.info("event={} ip={} " + details, prepend(event, args));
        }
    }

    public static void warn(String event, String details, Object... args) {
        log.warn("event={} ip={} " + details, prepend(event, args));
    }

    private static Object[] prepend(String event, Object[] args) {
        Object[] all = new Object[args.length + 2];
        all[0] = event;
        all[1] = clientIp();
        for (int i = 0; i < args.length; i++) {
            all[i + 2] = args[i] instanceof String text ? sanitize(text) : args[i];
        }
        return all;
    }

    /** Valores digitados pelo usuário não podem forjar linhas no log. */
    static String sanitize(String text) {
        String clean = text.replaceAll("[\\p{Cntrl}]", "_");
        return clean.length() > 160 ? clean.substring(0, 160) : clean;
    }

    private static String clientIp() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
            HttpServletRequest request = attributes.getRequest();
            return request.getRemoteAddr();
        }
        return "-";
    }
}
