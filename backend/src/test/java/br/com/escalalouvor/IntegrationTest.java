package br.com.escalalouvor;

import br.com.escalalouvor.band.Band;
import br.com.escalalouvor.band.BandService;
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

    @Autowired
    protected BandService bandService;

    /** A banda única da igreja, criada no primeiro uso pelos testes. */
    protected synchronized Band band() {
        return bandService.current().orElseGet(() -> {
            bandService.create("Banda de Teste", admin().getId());
            return bandService.current().orElseThrow();
        });
    }

    @Autowired
    protected br.com.escalalouvor.instrument.InstrumentRepository instrumentRepository;

    protected Long instrument(String name) {
        return instrumentRepository.findAll().stream().filter(i -> i.getName().equals(name)).findFirst()
                .orElseThrow().getId();
    }

    protected Long vocal() {
        return instrument("Vocal");
    }

    protected User musician(String name, boolean vocal, List<Long> instrumentIds) {
        List<Long> ids = new java.util.ArrayList<>(instrumentIds);
        if (vocal) {
            ids.add(vocal());
        }
        return musicianService.createMusician(new MusicianData(name, unique(name), "senha123", ids, null, true));
    }

    @Autowired
    protected br.com.escalalouvor.availability.AvailabilityRepository availabilityRepository;

    @Autowired
    protected br.com.escalalouvor.schedule.WorshipServiceRepository serviceRepository;

    /** Marca o músico como disponível no culto (como se ele tivesse respondido). */
    protected void available(Long serviceId, User... musicians) {
        for (User musician : musicians) {
            availabilityRepository.save(new br.com.escalalouvor.availability.Availability(
                    serviceRepository.getReferenceById(serviceId), users.getReferenceById(musician.getId()), true));
        }
    }

    protected User admin() {
        return users.save(new User("Admin", unique("admin"), passwordEncoder.encode("senha12345"), Role.ADMIN));
    }

    protected static String unique(String prefix) {
        return prefix.replace(' ', '.').toLowerCase() + "." + UUID.randomUUID().toString().substring(0, 8)
                + "@teste.local";
    }
}
