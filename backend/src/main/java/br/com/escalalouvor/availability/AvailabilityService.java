package br.com.escalalouvor.availability;

import br.com.escalalouvor.availability.AvailabilityDtos.MonthAvailabilityOverview;
import br.com.escalalouvor.availability.AvailabilityDtos.MusicianAvailability;
import br.com.escalalouvor.availability.AvailabilityDtos.MusicianResponseSummary;
import br.com.escalalouvor.availability.AvailabilityDtos.MyMonthAvailability;
import br.com.escalalouvor.availability.AvailabilityDtos.MyServiceAvailability;
import br.com.escalalouvor.availability.AvailabilityDtos.OpenMonth;
import br.com.escalalouvor.availability.AvailabilityDtos.ServiceAvailabilityResponse;
import br.com.escalalouvor.availability.AvailabilityDtos.ServiceSummary;
import br.com.escalalouvor.availability.AvailabilityDtos.SkillGroup;
import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.instrument.Instrument;
import br.com.escalalouvor.instrument.InstrumentDtos.InstrumentRef;
import br.com.escalalouvor.instrument.InstrumentRepository;
import br.com.escalalouvor.scale.ScaleAssignment;
import br.com.escalalouvor.scale.ScaleAssignmentRepository;
import br.com.escalalouvor.schedule.DayLabels;
import br.com.escalalouvor.schedule.MonthSchedule;
import br.com.escalalouvor.schedule.MonthScheduleRepository;
import br.com.escalalouvor.schedule.ScheduleService;
import br.com.escalalouvor.schedule.WorshipService;
import br.com.escalalouvor.schedule.WorshipServiceRepository;
import br.com.escalalouvor.user.MusicianProfile;
import br.com.escalalouvor.user.MusicianProfileRepository;
import br.com.escalalouvor.user.User;
import br.com.escalalouvor.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AvailabilityService {

    private final MonthScheduleRepository months;
    private final WorshipServiceRepository services;
    private final AvailabilityRepository availabilities;
    private final MusicianProfileRepository profiles;
    private final InstrumentRepository instruments;
    private final UserRepository users;
    private final ScheduleService scheduleService;
    private final ScaleAssignmentRepository assignments;
    private final Clock clock;

    public AvailabilityService(MonthScheduleRepository months, WorshipServiceRepository services,
            AvailabilityRepository availabilities, MusicianProfileRepository profiles,
            InstrumentRepository instruments, UserRepository users, ScheduleService scheduleService,
            ScaleAssignmentRepository assignments, Clock clock) {
        this.months = months;
        this.services = services;
        this.availabilities = availabilities;
        this.profiles = profiles;
        this.instruments = instruments;
        this.users = users;
        this.scheduleService = scheduleService;
        this.assignments = assignments;
        this.clock = clock;
    }

    // ----- Músico -----

    @Transactional(readOnly = true)
    public List<OpenMonth> openMonths() {
        return months.findByAvailabilityOpenTrueOrderByYearAscMonthAsc().stream()
                .map(m -> new OpenMonth(m.getYear(), m.getMonth(), true))
                .toList();
    }

    /** Meses que o músico consulta: os abertos e, a partir do mês atual, os já fechados. */
    @Transactional(readOnly = true)
    public List<OpenMonth> musicianMonths() {
        YearMonth current = YearMonth.now(clock);
        return months.findAll().stream()
                .filter(m -> m.isAvailabilityOpen() || !m.getYearMonth().isBefore(current))
                .sorted(Comparator.comparing(MonthSchedule::getYearMonth))
                .map(m -> new OpenMonth(m.getYear(), m.getMonth(), m.isAvailabilityOpen()))
                .toList();
    }

    /** Somente cultos ativos aparecem para o músico. */
    @Transactional(readOnly = true)
    public MyMonthAvailability myMonth(Long userId, int year, int month) {
        MonthSchedule schedule = months.findByYearAndMonth(year, month).orElse(null);
        if (schedule == null) {
            return new MyMonthAvailability(year, month, false, false, null, 0, List.of());
        }
        List<WorshipService> active = services.findActiveByMonth(schedule.getId());
        Map<Long, Availability> answers = answersOf(userId, active);
        boolean open = schedule.isAvailabilityOpen();
        // Funções do músico em escalas publicadas deste mês.
        Map<Long, List<String>> myFunctions = new HashMap<>();
        for (ScaleAssignment a : assignments.findForUserInMonth(userId, schedule.getId())) {
            if (a.getService().isPublished() && !a.isDeclined()) {
                myFunctions.computeIfAbsent(a.getService().getId(), k -> new ArrayList<>())
                        .add(a.getInstrument().getName());
            }
        }
        long published = active.stream().filter(WorshipService::isPublished).count();
        // Fechado o período, o mês mostra só os cultos em que o músico está escalado.
        List<MyServiceAvailability> rows = active.stream()
                .filter(s -> open || myFunctions.containsKey(s.getId()))
                .map(s -> {
                    Availability answer = answers.get(s.getId());
                    return new MyServiceAvailability(s.getId(), s.getServiceDate(), s.getStartTime(),
                            DayLabels.of(s.getDayOfWeek()), s.getDescription(),
                            answer == null ? null : answer.isAvailable(),
                            myFunctions.getOrDefault(s.getId(), List.of()));
                })
                .toList();
        Instant lastUpdate = answers.values().stream().map(Availability::getUpdatedAt).filter(Objects::nonNull)
                .max(Comparator.naturalOrder()).orElse(null);
        return new MyMonthAvailability(year, month, open, !answers.isEmpty(), lastUpdate, published, rows);
    }

    /**
     * Registra a resposta do músico para todos os cultos ativos do mês: os selecionados ficam
     * disponíveis e os demais indisponíveis. Só é aceito com o período aberto.
     */
    @Transactional
    public MyMonthAvailability save(Long userId, int year, int month, List<Long> availableServiceIds) {
        MonthSchedule schedule = months.findByYearAndMonth(year, month)
                .orElseThrow(() -> ApiException.notFound("Não há programação para este mês."));
        if (!schedule.isAvailabilityOpen()) {
            throw ApiException.badRequest("O período de disponibilidade deste mês está fechado.");
        }
        List<WorshipService> active = services.findActiveByMonth(schedule.getId());
        Set<Long> activeIds = active.stream().map(WorshipService::getId).collect(Collectors.toSet());
        Set<Long> selected = new HashSet<>(availableServiceIds);
        if (!activeIds.containsAll(selected)) {
            throw ApiException.badRequest("Um ou mais cultos selecionados não estão disponíveis para preenchimento.");
        }
        User user = users.getReferenceById(userId);
        Map<Long, Availability> answers = answersOf(userId, active);
        for (WorshipService service : active) {
            boolean available = selected.contains(service.getId());
            Availability answer = answers.get(service.getId());
            if (answer == null) {
                availabilities.save(new Availability(service, user, available));
            } else {
                answer.setAvailable(available);
            }
        }
        availabilities.flush();
        return myMonth(userId, year, month);
    }

    // ----- Administrador -----

    @Transactional(readOnly = true)
    public MonthAvailabilityOverview overview(int year, int month) {
        MonthSchedule schedule = months.findByYearAndMonth(year, month).orElse(null);
        List<MusicianProfile> musicians = profiles.findActiveWithDetails();
        if (schedule == null) {
            return new MonthAvailabilityOverview(year, month, false, false, musicians.size(), musicians.size(),
                    List.of(), List.of());
        }
        List<WorshipService> active = services.findActiveByMonth(schedule.getId());
        Set<Long> activeMusicianIds = musicians.stream().map(p -> p.getUser().getId()).collect(Collectors.toSet());
        List<Availability> all = active.isEmpty() ? List.of()
                : availabilities.findByServices(active.stream().map(WorshipService::getId).toList()).stream()
                        .filter(a -> activeMusicianIds.contains(a.getUser().getId()))
                        .toList();

        Map<Long, List<Availability>> byService = all.stream().collect(Collectors.groupingBy(a -> a.getService().getId()));
        List<ServiceSummary> serviceSummaries = active.stream().map(s -> {
            List<Availability> list = byService.getOrDefault(s.getId(), List.of());
            long yes = list.stream().filter(Availability::isAvailable).count();
            long no = list.size() - yes;
            return new ServiceSummary(scheduleService.toResponse(s), yes, no, musicians.size() - list.size());
        }).toList();

        Map<Long, List<Availability>> byUser = all.stream().collect(Collectors.groupingBy(a -> a.getUser().getId()));
        List<MusicianResponseSummary> musicianSummaries = musicians.stream().map(p -> {
            List<Availability> list = byUser.getOrDefault(p.getUser().getId(), List.of());
            long yes = list.stream().filter(Availability::isAvailable).count();
            return new MusicianResponseSummary(p.getUser().getId(), p.getUser().getFullName(), yes,
                    list.size() - yes, active.size() - list.size());
        }).toList();
        long pendingMusicians = musicianSummaries.stream()
                .filter(m -> m.availableCount() + m.unavailableCount() == 0).count();
        return new MonthAvailabilityOverview(year, month, true, schedule.isAvailabilityOpen(), musicians.size(),
                pendingMusicians, serviceSummaries, musicianSummaries);
    }

    @Transactional(readOnly = true)
    public ServiceAvailabilityResponse forService(Long serviceId) {
        WorshipService service = scheduleService.get(serviceId);
        List<MusicianAvailability> musicians = musicianStatuses(serviceId);

        List<SkillGroup> groups = new ArrayList<>();
        for (Instrument instrument : instruments.findByActiveTrueOrderByDisplayOrderAscNameAsc()) {
            groups.add(new SkillGroup(instrument.getId(), instrument.getName(), musicians.stream()
                    .filter(m -> m.status() == AvailabilityStatus.AVAILABLE)
                    .filter(m -> m.instruments().stream().anyMatch(i -> i.id().equals(instrument.getId())))
                    .toList()));
        }

        return new ServiceAvailabilityResponse(scheduleService.toResponse(service), groups, musicians,
                count(musicians, AvailabilityStatus.AVAILABLE), count(musicians, AvailabilityStatus.UNAVAILABLE),
                count(musicians, AvailabilityStatus.PENDING));
    }

    /** Situação de cada músico ativo para o culto. */
    @Transactional(readOnly = true)
    public List<MusicianAvailability> musicianStatuses(Long serviceId) {
        Map<Long, Boolean> answers = availabilities.findByService(serviceId).stream()
                .collect(Collectors.toMap(a -> a.getUser().getId(), Availability::isAvailable));
        return profiles.findActiveWithDetails().stream()
                .map(p -> {
                    Boolean answer = answers.get(p.getUser().getId());
                    AvailabilityStatus status = answer == null ? AvailabilityStatus.PENDING
                            : answer ? AvailabilityStatus.AVAILABLE : AvailabilityStatus.UNAVAILABLE;
                    List<InstrumentRef> refs = p.getInstruments().stream()
                            .sorted(Comparator.comparingInt(Instrument::getDisplayOrder))
                            .map(InstrumentRef::of).toList();
                    return new MusicianAvailability(p.getUser().getId(), p.getUser().getFullName(),
                            refs, status);
                })
                .toList();
    }

    private Map<Long, Availability> answersOf(Long userId, List<WorshipService> servicesOfMonth) {
        if (servicesOfMonth.isEmpty()) {
            return new HashMap<>();
        }
        return availabilities.findByUserAndServices(userId,
                        servicesOfMonth.stream().map(WorshipService::getId).toList()).stream()
                .collect(Collectors.toMap(a -> a.getService().getId(), Function.identity()));
    }

    private static long count(List<MusicianAvailability> list, AvailabilityStatus status) {
        return list.stream().filter(m -> m.status() == status).count();
    }
}
