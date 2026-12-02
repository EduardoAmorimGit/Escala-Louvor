package br.com.escalalouvor.seed;

import br.com.escalalouvor.availability.Availability;
import br.com.escalalouvor.availability.AvailabilityRepository;
import br.com.escalalouvor.instrument.InstrumentRepository;
import br.com.escalalouvor.repertoire.RepertoireDtos;
import br.com.escalalouvor.repertoire.RepertoireDtos.RepertoireItemRequest;
import br.com.escalalouvor.repertoire.RepertoireService;
import br.com.escalalouvor.scale.ScaleDtos.AssignmentRequest;
import br.com.escalalouvor.scale.ScaleService;
import br.com.escalalouvor.schedule.ScaleStatus;
import br.com.escalalouvor.schedule.ScheduleDtos.ServiceUpdateRequest;
import br.com.escalalouvor.schedule.ScheduleService;
import br.com.escalalouvor.schedule.WorshipService;
import br.com.escalalouvor.schedule.WorshipServiceRepository;
import br.com.escalalouvor.song.Song;
import br.com.escalalouvor.song.SongRepository;
import br.com.escalalouvor.user.MusicianService;
import br.com.escalalouvor.user.MusicianService.MusicianData;
import br.com.escalalouvor.user.Role;
import br.com.escalalouvor.user.User;
import br.com.escalalouvor.user.UserRepository;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Dados fictícios para demonstração (DEMO_DATA_ENABLED=true). Só roda com o banco sem
 * músicos, para nunca misturar com dados reais. Uso exclusivo em desenvolvimento.
 */
@Component
@Order(2)
public class DemoDataSeeder implements ApplicationRunner {

    public static final String DEMO_PASSWORD = "musico123";
    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final boolean enabled;
    private final UserRepository users;
    private final InstrumentRepository instruments;
    private final MusicianService musicianService;
    private final ScheduleService scheduleService;
    private final WorshipServiceRepository services;
    private final AvailabilityRepository availabilities;
    private final ScaleService scaleService;
    private final SongRepository songs;
    private final RepertoireService repertoireService;
    private final Clock clock;

    public DemoDataSeeder(@Value("${app.demo-data.enabled}") boolean enabled, UserRepository users,
            InstrumentRepository instruments, MusicianService musicianService, ScheduleService scheduleService,
            WorshipServiceRepository services, AvailabilityRepository availabilities, ScaleService scaleService,
            SongRepository songs, RepertoireService repertoireService, Clock clock,
            org.springframework.core.env.Environment environment) {
        // Os dados de demonstração criam contas com senha conhecida: só no desenvolvimento.
        if (enabled && !environment.acceptsProfiles(org.springframework.core.env.Profiles.of("dev"))) {
            throw new IllegalStateException("DEMO_DATA_ENABLED só pode ser usado no perfil dev");
        }
        this.enabled = enabled;
        this.users = users;
        this.instruments = instruments;
        this.musicianService = musicianService;
        this.scheduleService = scheduleService;
        this.services = services;
        this.availabilities = availabilities;
        this.scaleService = scaleService;
        this.songs = songs;
        this.repertoireService = repertoireService;
        this.clock = clock;
    }

    private record Demo(String key, String name, boolean vocal, boolean active, String... instruments) {
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!enabled || users.countByRole(Role.MUSICIAN) > 0) {
            return;
        }
        log.info("Criando dados de demonstração...");

        Map<String, Long> instrumentIds = new HashMap<>();
        instruments.findAll().forEach(i -> instrumentIds.put(i.getName(), i.getId()));

        List<Demo> demo = List.of(
                new Demo("joao", "João Silva", false, true, "Violão", "Baixo"),
                new Demo("pedro", "Pedro Santos", false, true, "Violão"),
                new Demo("lucas", "Lucas Oliveira", true, true, "Violão", "Guitarra"),
                new Demo("marcos", "Marcos Pereira", false, true, "Guitarra"),
                new Demo("andre", "André Costa", false, true, "Guitarra", "Teclado"),
                new Demo("felipe", "Felipe Rodrigues", false, true, "Baixo"),
                new Demo("ana", "Ana Souza", true, true, "Teclado"),
                new Demo("carlos", "Carlos Lima", false, true, "Teclado"),
                new Demo("bruno", "Bruno Almeida", false, true, "Bateria"),
                new Demo("rafael", "Rafael Gomes", false, true, "Bateria"),
                new Demo("maria", "Maria Fernandes", true, true),
                new Demo("juliana", "Juliana Ribeiro", true, true, "Violão"),
                new Demo("beatriz", "Beatriz Martins", true, true),
                new Demo("gabriel", "Gabriel Carvalho", false, false, "Baixo", "Bateria"));

        Map<String, User> musicians = new LinkedHashMap<>();
        for (Demo d : demo) {
            List<Long> ids = new ArrayList<>();
            if (d.vocal()) {
                ids.add(instrumentIds.get("Vocal"));
            }
            for (String instrument : d.instruments()) {
                ids.add(instrumentIds.get(instrument));
            }
            musicians.put(d.key(), musicianService.createMusician(new MusicianData(d.name(),
                    d.key() + "@escala.local", DEMO_PASSWORD, ids, null, d.active())));
        }

        // Programação do próximo mês (com respostas) e do seguinte (aguardando respostas).
        YearMonth next = YearMonth.now(clock).plusMonths(1);
        YearMonth following = next.plusMonths(1);
        scheduleService.generate(next.getYear(), next.getMonthValue());
        scheduleService.generate(following.getYear(), following.getMonthValue());
        scheduleService.setAvailabilityOpen(next.getYear(), next.getMonthValue(), true);
        scheduleService.setAvailabilityOpen(following.getYear(), following.getMonthValue(), true);

        List<WorshipService> nextServices = servicesOf(next);

        // Um culto desativado (último domingo de manhã do mês) para demonstrar a funcionalidade.
        nextServices.stream()
                .filter(s -> s.getStartTime().equals(LocalTime.of(10, 0)))
                .reduce((first, second) -> second)
                .ifPresent(s -> scheduleService.update(s.getId(), new ServiceUpdateRequest(null,
                        "Culto cancelado: programação especial de fim de ano.", false)));
        nextServices = servicesOf(next);

        // Disponibilidades variadas. Carlos e Beatriz ainda não responderam.
        Set<String> pending = Set.of("carlos", "beatriz", "gabriel");
        int userIndex = 0;
        for (Map.Entry<String, User> entry : musicians.entrySet()) {
            userIndex++;
            if (pending.contains(entry.getKey())) {
                continue;
            }
            int serviceIndex = 0;
            for (WorshipService service : nextServices) {
                serviceIndex++;
                if (!service.isActive()) {
                    continue;
                }
                boolean available = ((userIndex * 31 + serviceIndex * 17) % 10) < 7;
                availabilities.save(new Availability(service, entry.getValue(), available));
            }
        }

        // Escalas de exemplo nos três primeiros cultos de fim de semana do mês.
        List<WorshipService> weekend = nextServices.stream()
                .filter(WorshipService::isActive)
                .filter(s -> s.getDayOfWeek() != java.time.DayOfWeek.TUESDAY)
                .limit(3)
                .toList();
        Map<String, Long> songIds = seedSongs();

        if (weekend.size() >= 3) {
            WorshipService first = weekend.get(0);
            List<String[]> firstTeam = List.of(new String[] {"maria", null}, new String[] {"juliana", null},
                    new String[] {"joao", "Violão"}, new String[] {"marcos", "Guitarra"},
                    new String[] {"felipe", "Baixo"}, new String[] {"ana", "Teclado"},
                    new String[] {"bruno", "Bateria"});
            assign(first, firstTeam, musicians, instrumentIds, ScaleStatus.PUBLISHED);
            repertoireService.save(first.getId(), List.of(
                    item(songIds, "Bondade de Deus", "G", vocalists(musicians, "maria")),
                    item(songIds, "Ousado Amor", "D", vocalists(musicians, "juliana")),
                    item(songIds, "Grandes Coisas", "A", vocalists(musicians, "maria")),
                    item(songIds, "Aquieta Minh'alma", "E", vocalists(musicians, "juliana"))));

            WorshipService second = weekend.get(1);
            List<String[]> secondTeam = List.of(new String[] {"ana", null}, new String[] {"lucas", null},
                    new String[] {"pedro", "Violão"}, new String[] {"andre", "Guitarra"},
                    new String[] {"joao", "Baixo"}, new String[] {"ana", "Teclado"},
                    new String[] {"rafael", "Bateria"});
            assign(second, secondTeam, musicians, instrumentIds, ScaleStatus.PUBLISHED);
            repertoireService.save(second.getId(), List.of(
                    item(songIds, "Lugar Secreto", "C", vocalists(musicians, "ana")),
                    item(songIds, "Raridade", "B", vocalists(musicians, "lucas")),
                    item(songIds, "Deus de Promessas", "G", vocalists(musicians, "ana")),
                    item(songIds, "Tua Graça Me Basta", "D", vocalists(musicians, "lucas"))));

            WorshipService third = weekend.get(2);
            List<String[]> thirdTeam = List.of(new String[] {"maria", null}, new String[] {"lucas", "Violão"},
                    new String[] {"bruno", "Bateria"});
            assign(third, thirdTeam, musicians, instrumentIds, ScaleStatus.DRAFT);
        }
        log.info("Dados de demonstração criados: {} músicos, cultos de {} e {}.", musicians.size(), next, following);
    }

    private List<WorshipService> servicesOf(YearMonth month) {
        LocalDate start = month.atDay(1);
        LocalDate end = month.atEndOfMonth();
        return services.findAll().stream()
                .filter(s -> !s.getServiceDate().isBefore(start) && !s.getServiceDate().isAfter(end))
                .sorted((a, b) -> a.getServiceDate().equals(b.getServiceDate())
                        ? a.getStartTime().compareTo(b.getStartTime())
                        : a.getServiceDate().compareTo(b.getServiceDate()))
                .toList();
    }

    private void assign(WorshipService service, List<String[]> team, Map<String, User> musicians,
            Map<String, Long> instrumentIds, ScaleStatus status) {
        List<AssignmentRequest> requests = new ArrayList<>();
        Set<Long> assigned = new HashSet<>();
        for (String[] member : team) {
            User user = musicians.get(member[0]);
            requests.add(new AssignmentRequest(user.getId(), instrumentIds.get(member[1] == null ? "Vocal" : member[1])));
            assigned.add(user.getId());
        }
        // Os escalados aparecem como disponíveis naquele culto.
        for (Availability a : availabilities.findByService(service.getId())) {
            if (assigned.contains(a.getUser().getId()) && !a.isAvailable()) {
                a.setAvailable(true);
                availabilities.save(a);
            }
        }
        scaleService.save(service.getId(), requests, status);
    }

    private Map<String, Long> seedSongs() {
        String[][] data = {
                {"Bondade de Deus", "Isaías Saad", "G"},
                {"Ousado Amor", "Isaías Saad", "D"},
                {"Lugar Secreto", "Gabriela Rocha", "C"},
                {"Grandes Coisas", "Fernandinho", "A"},
                {"Aquieta Minh'alma", "Ministério Zoe", "E"},
                {"Raridade", "Anderson Freire", "B"},
                {"Deus de Promessas", "Davi Sacer", "G"},
                {"Tua Graça Me Basta", "Toque no Altar", "D"},
                {"Nada Além do Sangue", "Fernandinho", "E"},
                {"Teu Amor Não Falha", "Nívea Soares", "C"},
                {"Me Atraiu", "Gabriela Rocha", "A"},
                {"Ninguém Explica Deus", "Preto no Branco", "F"}};
        Map<String, Long> ids = new HashMap<>();
        for (String[] row : data) {
            Song song = new Song(row[0]);
            song.setArtist(row[1]);
            song.setOriginalKey(row[2]);
            song.setLink("https://www.youtube.com/results?search_query="
                    + URLEncoder.encode(row[0] + " " + row[1], StandardCharsets.UTF_8));
            ids.put(row[0], songs.save(song).getId());
        }
        return ids;
    }

    private static List<Long> vocalists(Map<String, User> musicians, String... keys) {
        List<Long> ids = new ArrayList<>();
        for (String key : keys) {
            ids.add(musicians.get(key).getId());
        }
        return ids;
    }

    private static RepertoireItemRequest item(Map<String, Long> songIds, String title, String key,
            List<Long> vocalistIds) {
        return new RepertoireItemRequest(songIds.get(title), null, null, null,
                vocalistIds.stream().map(id -> new RepertoireDtos.VocalistRequest(id, key)).toList());
    }
}
