package br.com.escalalouvor.auth;

import br.com.escalalouvor.user.Role;
import br.com.escalalouvor.user.User;
import br.com.escalalouvor.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Cria a primeira conta administrativa a partir de ADMIN_EMAIL / ADMIN_PASSWORD, somente se
 * o e-mail ainda não existir. Nunca altera uma conta existente.
 */
@Component
@Order(1)
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final String name;
    private final String email;
    private final String password;

    public AdminBootstrap(UserRepository users, PasswordEncoder passwordEncoder,
            @Value("${app.admin.name}") String name,
            @Value("${app.admin.email}") String email,
            @Value("${app.admin.password}") String password) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.name = name;
        this.email = email;
        this.password = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (email == null || email.isBlank()) {
            if (users.countByRole(Role.ADMIN) == 0) {
                log.warn("Nenhum administrador cadastrado. Defina ADMIN_EMAIL e ADMIN_PASSWORD para criar o primeiro.");
            }
            return;
        }
        User existing = users.findByEmailIgnoreCase(email.trim()).orElse(null);
        if (existing != null) {
            if (existing.isAdmin() && password != null && !password.isBlank()) {
                log.warn("A conta administrativa já existe: remova ADMIN_PASSWORD do ambiente. "
                        + "O líder troca a própria senha pelo sistema.");
            }
            if (!existing.isAdmin()) {
                log.error("ADMIN_EMAIL ({}) pertence a uma conta de músico. Nenhum administrador foi criado; "
                        + "defina outro e-mail em ADMIN_EMAIL.", email.trim());
            }
            return;
        }
        if (password == null || password.length() < 8) {
            throw new IllegalStateException("ADMIN_PASSWORD deve ter pelo menos 8 caracteres.");
        }
        users.save(new User(name.trim(), email.trim().toLowerCase(), passwordEncoder.encode(password), Role.ADMIN));
        log.info("Conta administrativa criada para {}", email.trim());
    }
}
