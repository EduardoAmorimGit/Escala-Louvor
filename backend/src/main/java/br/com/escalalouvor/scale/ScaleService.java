package br.com.escalalouvor.scale;

import br.com.escalalouvor.availability.AvailabilityDtos.MusicianAvailability;
import br.com.escalalouvor.availability.AvailabilityService;
import br.com.escalalouvor.availability.AvailabilityStatus;
import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.instrument.Instrument;
import br.com.escalalouvor.instrument.InstrumentService;
import br.com.escalalouvor.scale.ScaleDtos.AssignmentRequest;
import br.com.escalalouvor.scale.ScaleDtos.AssignmentResponse;
import br.com.escalalouvor.scale.ScaleDtos.ScaleResponse;
import br.com.escalalouvor.schedule.ScaleStatus;
import br.com.escalalouvor.schedule.ScheduleService;
import br.com.escalalouvor.schedule.WorshipService;
import br.com.escalalouvor.user.Role;
import br.com.escalalouvor.user.User;
import br.com.escalalouvor.user.UserRepository;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ScaleService {

    private final ScaleAssignmentRepository assignments;
    private final ScheduleService scheduleService;
    private final AvailabilityService availabilityService;
    private final InstrumentService instrumentService;
    private final UserRepository users;
    private final br.com.escalalouvor.user.MusicianProfileRepository profiles;
    private final ParticipationResolver participationResolver;

    public ScaleService(ScaleAssignmentRepository assignments, ScheduleService scheduleService,
            AvailabilityService availabilityService, InstrumentService instrumentService, UserRepository users,
            br.com.escalalouvor.user.MusicianProfileRepository profiles, ParticipationResolver participationResolver) {
        this.assignments = assignments;
        this.scheduleService = scheduleService;
        this.availabilityService = availabilityService;
        this.instrumentService = instrumentService;
        this.users = users;
        this.profiles = profiles;
        this.participationResolver = participationResolver;
    }

    @Transactional(readOnly = true)
    public ScaleResponse get(Long serviceId) {
        WorshipService service = scheduleService.get(serviceId);
        List<MusicianAvailability> candidates = availabilityService.musicianStatuses(serviceId);
        Map<Long, AvailabilityStatus> statuses = candidates.stream()
                .collect(Collectors.toMap(MusicianAvailability::id, MusicianAvailability::status));
        List<ScaleAssignment> rows = assignments.findByService(serviceId);
        Map<Long, Participation> participation = participationResolver.resolve(serviceId, rows);
        List<AssignmentResponse> current = rows.stream()
                .map(a -> new AssignmentResponse(a.getId(), a.getUser().getId(), a.getUser().getFullName(),
                        a.getInstrument().getId(), functionName(a), a.isVocal(), a.getUser().isActive(),
                        statuses.getOrDefault(a.getUser().getId(), AvailabilityStatus.PENDING),
                        participation.get(a.getUser().getId())))
                .toList();
        return new ScaleResponse(scheduleService.toResponse(service), current, candidates);
    }

    /**
     * Substitui a escala do culto. Cada músico toca no máximo um instrumento por culto; o vocal
     * pode ser acumulado com o instrumento.
     */
    @Transactional
    public ScaleResponse save(Long serviceId, List<AssignmentRequest> requested, ScaleStatus status) {
        WorshipService service = scheduleService.get(serviceId);
        if (!service.isActive()) {
            throw ApiException.badRequest("Este culto está desativado. Reative-o para editar a escala.");
        }
        Set<String> seen = new HashSet<>();
        for (AssignmentRequest r : requested) {
            if (!seen.add(r.userId() + ":" + r.instrumentId())) {
                throw ApiException.badRequest("O mesmo músico foi adicionado duas vezes na mesma função.");
            }
        }
        if (status == ScaleStatus.PUBLISHED && requested.isEmpty()) {
            throw ApiException.badRequest("Adicione pelo menos um integrante antes de publicar a escala.");
        }

        List<ScaleAssignment> current = assignments.findByService(serviceId);
        Set<Long> currentUsers = current.stream().map(a -> a.getUser().getId()).collect(Collectors.toSet());
        // Quem recusou continua como recusado enquanto permanecer na escala.
        Set<Long> declinedUsers = current.stream().filter(ScaleAssignment::isDeclined)
                .map(a -> a.getUser().getId()).collect(Collectors.toSet());
        Set<String> currentPairs = current.stream()
                .map(a -> a.getUser().getId() + ":" + a.getInstrument().getId()).collect(Collectors.toSet());
        Map<Long, User> musicians = loadMusicians(requested, currentUsers);
        Map<Long, Instrument> instrumentCache = new HashMap<>();
        for (AssignmentRequest r : requested) {
            Instrument instrument = instrumentCache.computeIfAbsent(r.instrumentId(), instrumentService::get);
            boolean alreadySaved = currentPairs.contains(r.userId() + ":" + r.instrumentId());
            if (!instrument.isActive() && !alreadySaved) {
                throw ApiException.badRequest("O instrumento " + instrument.getName() + " está desativado.");
            }
            // Só pode exercer a função quem tem essa habilidade no cadastro.
            boolean hasSkill = profiles.findByUserId(r.userId()).map(p -> p.plays(r.instrumentId())).orElse(false);
            if (!hasSkill && !alreadySaved) {
                throw ApiException.badRequest(musicians.get(r.userId()).getFullName() + " não tem "
                        + instrument.getName() + " nas habilidades do cadastro.");
            }
        }
        Set<Long> withInstrument = new HashSet<>();
        for (AssignmentRequest r : requested) {
            if (!instrumentCache.get(r.instrumentId()).isVocal() && !withInstrument.add(r.userId())) {
                throw ApiException.badRequest(musicians.get(r.userId()).getFullName()
                        + " já está em outro instrumento neste culto. Cada músico toca apenas um instrumento"
                        + " por culto (o vocal pode ser acumulado).");
            }
        }
        assignments.deleteByService(serviceId);
        WorshipService managed = scheduleService.get(serviceId);
        int position = 0;
        for (AssignmentRequest r : requested) {
            Instrument instrument = instrumentCache.get(r.instrumentId());
            ScaleAssignment row = new ScaleAssignment(managed, musicians.get(r.userId()), instrument, position++);
            row.setDeclined(declinedUsers.contains(r.userId()));
            assignments.save(row);
        }
        if (status == ScaleStatus.PUBLISHED) {
            managed.publish();
        } else {
            managed.unpublish();
        }
        assignments.flush();
        return get(serviceId);
    }

    @Transactional
    public ScaleResponse setStatus(Long serviceId, ScaleStatus status) {
        WorshipService service = scheduleService.get(serviceId);
        if (status == ScaleStatus.PUBLISHED) {
            if (!service.isActive()) {
                throw ApiException.badRequest("Não é possível publicar a escala de um culto desativado.");
            }
            if (assignments.countByService(serviceId) == 0) {
                throw ApiException.badRequest("Adicione pelo menos um integrante antes de publicar a escala.");
            }
            service.publish();
        } else {
            service.unpublish();
        }
        return get(serviceId);
    }

    public static String functionName(ScaleAssignment assignment) {
        return assignment.getInstrument().getName();
    }

    /** Músicos da escala; quem foi desativado só é aceito se já estava escalado neste culto. */
    private Map<Long, User> loadMusicians(List<AssignmentRequest> requested, Set<Long> alreadyAssigned) {
        Set<Long> ids = requested.stream().map(AssignmentRequest::userId).collect(Collectors.toSet());
        Map<Long, User> found = users.findAllById(ids).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        for (Long id : ids) {
            User user = found.get(id);
            if (user == null || user.getRole() != Role.MUSICIAN) {
                throw ApiException.badRequest("Músico não encontrado.");
            }
            if (!user.isActive() && !alreadyAssigned.contains(id)) {
                throw ApiException.badRequest(user.getFullName() + " está com o cadastro desativado.");
            }
        }
        return found;
    }
}
