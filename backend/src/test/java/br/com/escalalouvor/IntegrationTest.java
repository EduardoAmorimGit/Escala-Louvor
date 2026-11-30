package br.com.escalalouvor;

import br.com.escalalouvor.user.MusicianService;
import br.com.escalalouvor.user.MusicianService.MusicianData;
import br.com.escalalouvor.user.Role;
import br.com.escalalouvor.user.User;
import br.com.escalalouvor.user.UserRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

/** Base dos testes de integração (PostgreSQL real via Testcontainers). */
@SpringBootTest
@ActiveProfiles("test")
public abstract class IntegrationTest {

    @Autowired
    protected MusicianService musicianService;

    @Autowired
    protected UserRepository users;

    @Autowired
    protected PasswordEncoder passwordEncoder;

    protected User musician(String name, boolean vocal, List<Long> instrumentIds) {
        return musicianService.createMusician(new MusicianData(name, unique(name), "senha123", instrumentIds,
                vocal, null, true));
    }

    protected User admin() {
        return users.save(new User("Admin", unique("admin"), passwordEncoder.encode("senha12345"), Role.ADMIN));
    }

    protected static String unique(String prefix) {
        return prefix.replace(' ', '.').toLowerCase() + "." + UUID.randomUUID().toString().substring(0, 8)
                + "@teste.local";
    }
}
