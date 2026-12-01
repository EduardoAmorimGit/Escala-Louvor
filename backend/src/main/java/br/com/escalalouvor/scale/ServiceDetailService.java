package br.com.escalalouvor.scale;

import br.com.escalalouvor.availability.Availability;
import br.com.escalalouvor.availability.AvailabilityRepository;
import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.user.UserRepository;
import br.com.escalalouvor.repertoire.RepertoireService;
import br.com.escalalouvor.repertoire.ServiceSongRepository;
import br.com.escalalouvor.scale.ServiceDetailDtos.MyScaleEntry;
import br.com.escalalouvor.scale.ServiceDetailDtos.ServiceDetail;
import br.com.escalalouvor.scale.ServiceDetailDtos.FunctionRef;
import br.com.escalalouvor.scale.ServiceDetailDtos.TeamMember;
import br.com.escalalouvor.schedule.ScheduleService;
import br.com.escalalouvor.schedule.WorshipService;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Detalhes do culto (equipe + repertório) e a escala do músico. */
@Service
public class ServiceDetailService {

    private final ScheduleService scheduleService;
    private final ScaleAssignmentRepository assignments;
    private final ServiceSongRepository serviceSongs;
    private final RepertoireService repertoireService;
    private final ParticipationResolver participationResolver;
    private final AvailabilityRepository availabilities;
    private final UserRepository users;
    private final Clock clock;

    public ServiceDetailService(ScheduleService scheduleService, ScaleAssignmentRepository assignments,
            ServiceSongRepository serviceSongs, RepertoireService repertoireService,
            ParticipationResolver participationResolver, AvailabilityRepository availabilities, UserRepository users,
            Clock clock) {
        this.scheduleService = scheduleService;
        this.assignments = assignments;
        this.serviceSongs = serviceSongs;
        this.repertoireService = repertoireService;
        this.participationResolver = participationResolver;
        this.availabilities = availabilities;
        this.users = users;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public ServiceDetail forAdmin(Long serviceId) {
        return build(scheduleService.get(serviceId), null);
    }

    /**
     * O músico só vê culto ativo, com escala publicada e no qual esteja escalado (e não tenha
     * recusado). Os demais casos respondem 404 para não revelar o conteúdo restrito.
     */
    @Transactional(readOnly = true)
    public ServiceDetail forMusician(Long serviceId, Long userId) {
        WorshipService service = visibleServiceFor(serviceId, userId);
        return build(service, userId);
    }

    @Transactional(readOnly = true)
    public List<MyScaleEntry> myUpcoming(Long userId) {
        LocalDate today = LocalDate.now(clock);
        Map<Long, List<ScaleAssignment>> byService = assignments.findPublishedUpcomingForUser(userId, today).stream()
                .collect(Collectors.groupingBy(a -> a.getService().getId(), LinkedHashMap::new, Collectors.toList()));
        List<MyScaleEntry> entries = new ArrayList<>();
        for (List<ScaleAssignment> list : byService.values()) {
            if (list.stream().allMatch(ScaleAssignment::isDeclined)) {
                continue;
            }
            WorshipService service = list.get(0).getService();
            List<ScaleAssignment> all = assignments.findByService(service.getId());
            Map<Long, Participation> participation = participationResolver.resolve(service.getId(), all);
            List<String> functions = list.stream().map(ScaleService::functionName).toList();
            int teamSize = (int) participation.values().stream().filter(p -> p == Participation.CONFIRMED).count();
            entries.add(new MyScaleEntry(scheduleService.toResponse(service), functions, teamSize,
                    (int) serviceSongs.countByService(service.getId()), participation.get(userId)));
        }
        return entries;
    }

    /**
     * O músico escalado sem ter marcado disponibilidade confirma (passa a aparecer na escala e fica
     * disponível no culto) ou recusa (sai da escala).
     */
    @Transactional
    public ServiceDetail answerParticipation(Long serviceId, Long userId, boolean participate) {
        WorshipService service = visibleServiceFor(serviceId, userId);
        List<ScaleAssignment> mine = assignments.findByService(serviceId).stream()
                .filter(a -> a.getUser().getId().equals(userId)).toList();
        Participation current = participationResolver.resolve(serviceId, mine).get(userId);
        if (current != Participation.PENDING) {
            throw ApiException.badRequest("Sua participação neste culto já está definida.");
        }
        Availability answer = availabilities.findByService(serviceId).stream()
                .filter(a -> a.getUser().getId().equals(userId)).findFirst()
                .orElseGet(() -> availabilities.save(new Availability(service, users.getReferenceById(userId), participate)));
        answer.setAvailable(participate);
        if (!participate) {
            mine.forEach(a -> a.setDeclined(true));
        }
        assignments.flush();
        return participate ? build(service, userId) : null;
    }

    private WorshipService visibleServiceFor(Long serviceId, Long userId) {
        WorshipService service = scheduleService.get(serviceId);
        boolean assigned = assignments.findByService(serviceId).stream()
                .anyMatch(a -> a.getUser().getId().equals(userId) && !a.isDeclined());
        if (!service.isActive() || !service.isPublished() || !assigned) {
            throw ApiException.notFound("Culto não encontrado na sua escala.");
        }
        return service;
    }

    /** Para o músico, a equipe mostra só quem confirmou (e ele mesmo); o líder vê todos. */
    private ServiceDetail build(WorshipService service, Long viewerId) {
        List<ScaleAssignment> rows = assignments.findByService(service.getId());
        Map<Long, Participation> participation = participationResolver.resolve(service.getId(), rows);
        Map<Long, TeamMember> team = new LinkedHashMap<>();
        List<String> myFunctions = new ArrayList<>();
        for (ScaleAssignment a : rows) {
            Long id = a.getUser().getId();
            Participation p = participation.get(id);
            boolean visible = viewerId == null || id.equals(viewerId) || p == Participation.CONFIRMED;
            if (!visible) {
                continue;
            }
            String function = ScaleService.functionName(a);
            team.computeIfAbsent(id, k -> new TeamMember(k, a.getUser().getFullName(), new ArrayList<>(), p))
                    .functions().add(new FunctionRef(function, a.isVocal()));
            if (id.equals(viewerId)) {
                myFunctions.add(function);
            }
        }
        return new ServiceDetail(scheduleService.toResponse(service), new ArrayList<>(team.values()),
                repertoireService.items(service.getId()), myFunctions,
                viewerId == null ? null : participation.get(viewerId));
    }
}
