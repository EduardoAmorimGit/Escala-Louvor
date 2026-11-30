package br.com.escalalouvor.schedule;

import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.repertoire.ServiceSongRepository;
import br.com.escalalouvor.scale.ScaleAssignmentRepository;
import br.com.escalalouvor.schedule.ScheduleDtos.GenerateResponse;
import br.com.escalalouvor.schedule.ScheduleDtos.MonthResponse;
import br.com.escalalouvor.schedule.ScheduleDtos.ServiceResponse;
import br.com.escalalouvor.schedule.ScheduleDtos.ServiceUpdateRequest;
import java.time.YearMonth;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ScheduleService {

    private final MonthScheduleRepository months;
    private final WorshipServiceRepository services;
    private final ScaleAssignmentRepository assignments;
    private final ServiceSongRepository serviceSongs;

    public ScheduleService(MonthScheduleRepository months, WorshipServiceRepository services,
            ScaleAssignmentRepository assignments, ServiceSongRepository serviceSongs) {
        this.months = months;
        this.services = services;
        this.assignments = assignments;
        this.serviceSongs = serviceSongs;
    }

    /** @param status "active", "inactive" ou nulo/"all" */
    @Transactional(readOnly = true)
    public MonthResponse getMonth(int year, int month, String status) {
        YearMonth yearMonth = validMonth(year, month);
        return months.findByYearAndMonth(yearMonth.getYear(), yearMonth.getMonthValue())
                .map(schedule -> toResponse(schedule, status))
                .orElseGet(() -> new MonthResponse(year, month, false, false, 0, 0, List.of()));
    }

    /**
     * Gera os cultos do mês conforme a programação semanal. Cultos que já existem (mesma data e
     * horário) são mantidos como estão, inclusive se estiverem desativados: não há duplicidade.
     */
    @Transactional
    public GenerateResponse generate(int year, int month) {
        YearMonth yearMonth = validMonth(year, month);
        MonthSchedule schedule = months.findByYearAndMonth(year, month)
                .orElseGet(() -> months.save(new MonthSchedule(yearMonth)));
        int created = 0;
        int skipped = 0;
        for (WeeklyProgram.PlannedService planned : WeeklyProgram.plan(yearMonth)) {
            if (services.existsByServiceDateAndStartTime(planned.date(), planned.time())) {
                skipped++;
                continue;
            }
            services.save(new WorshipService(schedule, planned.date(), planned.time(), planned.description()));
            created++;
        }
        return new GenerateResponse(created, skipped, toResponse(schedule, null));
    }

    @Transactional
    public MonthResponse setAvailabilityOpen(int year, int month, boolean open) {
        validMonth(year, month);
        MonthSchedule schedule = months.findByYearAndMonth(year, month)
                .orElseThrow(() -> ApiException.badRequest("Gere a programação do mês antes de abrir a disponibilidade."));
        schedule.setAvailabilityOpen(open);
        return toResponse(schedule, null);
    }

    /** Altera somente este culto: os demais do mesmo dia não são afetados. */
    @Transactional
    public ServiceResponse update(Long serviceId, ServiceUpdateRequest request) {
        WorshipService service = get(serviceId);
        if (request.description() != null) {
            if (request.description().isBlank()) {
                throw ApiException.badRequest("A descrição não pode ficar vazia.");
            }
            service.setDescription(request.description().trim());
        }
        if (request.notes() != null) {
            service.setNotes(request.notes().isBlank() ? null : request.notes().trim());
        }
        if (request.active() != null) {
            service.setActive(request.active());
        }
        return toResponse(service);
    }

    @Transactional(readOnly = true)
    public ServiceResponse getResponse(Long serviceId) {
        return toResponse(get(serviceId));
    }

    public WorshipService get(Long serviceId) {
        return services.findById(serviceId).orElseThrow(() -> ApiException.notFound("Culto não encontrado."));
    }

    public ServiceResponse toResponse(WorshipService service) {
        return ServiceResponse.of(service, assignments.countByService(service.getId()),
                serviceSongs.countByService(service.getId()));
    }

    private MonthResponse toResponse(MonthSchedule schedule, String status) {
        List<WorshipService> all = services.findByMonth(schedule.getId());
        long active = all.stream().filter(WorshipService::isActive).count();
        List<ServiceResponse> filtered = all.stream()
                .filter(s -> status == null || "all".equalsIgnoreCase(status)
                        || ("active".equalsIgnoreCase(status) && s.isActive())
                        || ("inactive".equalsIgnoreCase(status) && !s.isActive()))
                .map(this::toResponse)
                .toList();
        return new MonthResponse(schedule.getYear(), schedule.getMonth(), true, schedule.isAvailabilityOpen(),
                active, all.size() - active, filtered);
    }

    private static YearMonth validMonth(int year, int month) {
        if (month < 1 || month > 12 || year < 2000 || year > 2100) {
            throw ApiException.badRequest("Mês ou ano inválido.");
        }
        return YearMonth.of(year, month);
    }
}
