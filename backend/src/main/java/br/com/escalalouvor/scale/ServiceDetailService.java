package br.com.escalalouvor.scale;

import br.com.escalalouvor.common.ApiException;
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
    private final Clock clock;

    public ServiceDetailService(ScheduleService scheduleService, ScaleAssignmentRepository assignments,
            ServiceSongRepository serviceSongs, RepertoireService repertoireService, Clock clock) {
        this.scheduleService = scheduleService;
        this.assignments = assignments;
        this.serviceSongs = serviceSongs;
        this.repertoireService = repertoireService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public ServiceDetail forAdmin(Long serviceId) {
        return build(scheduleService.get(serviceId), null);
    }

    /**
     * O músico só vê culto ativo, com escala publicada e no qual esteja escalado. Os demais
     * casos respondem 404 para não revelar o conteúdo restrito.
     */
    @Transactional(readOnly = true)
    public ServiceDetail forMusician(Long serviceId, Long userId) {
        WorshipService service = scheduleService.get(serviceId);
        if (!service.isActive() || !service.isPublished() || !assignments.isAssigned(serviceId, userId)) {
            throw ApiException.notFound("Culto não encontrado na sua escala.");
        }
        return build(service, userId);
    }

    @Transactional(readOnly = true)
    public List<MyScaleEntry> myUpcoming(Long userId) {
        LocalDate today = LocalDate.now(clock);
        Map<Long, List<ScaleAssignment>> byService = assignments.findPublishedUpcomingForUser(userId, today).stream()
                .collect(Collectors.groupingBy(a -> a.getService().getId(), LinkedHashMap::new, Collectors.toList()));
        List<MyScaleEntry> entries = new ArrayList<>();
        for (List<ScaleAssignment> list : byService.values()) {
            WorshipService service = list.get(0).getService();
            List<String> functions = list.stream().map(ScaleService::functionName).toList();
            int teamSize = (int) assignments.findByService(service.getId()).stream()
                    .map(a -> a.getUser().getId()).distinct().count();
            entries.add(new MyScaleEntry(scheduleService.toResponse(service), functions, teamSize,
                    (int) serviceSongs.countByService(service.getId())));
        }
        return entries;
    }

    private ServiceDetail build(WorshipService service, Long viewerId) {
        Map<Long, TeamMember> team = new LinkedHashMap<>();
        List<String> myFunctions = new ArrayList<>();
        for (ScaleAssignment a : assignments.findByService(service.getId())) {
            String function = ScaleService.functionName(a);
            team.computeIfAbsent(a.getUser().getId(),
                    id -> new TeamMember(id, a.getUser().getFullName(), new ArrayList<>()))
                    .functions().add(new FunctionRef(function, a.isVocal()));
            if (a.getUser().getId().equals(viewerId)) {
                myFunctions.add(function);
            }
        }
        return new ServiceDetail(scheduleService.toResponse(service), new ArrayList<>(team.values()),
                repertoireService.items(service.getId()),
                myFunctions);
    }
}
