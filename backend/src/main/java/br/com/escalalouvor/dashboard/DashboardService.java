package br.com.escalalouvor.dashboard;

import br.com.escalalouvor.availability.AvailabilityDtos.MonthAvailabilityOverview;
import br.com.escalalouvor.availability.AvailabilityDtos.MyMonthAvailability;
import br.com.escalalouvor.availability.AvailabilityDtos.OpenMonth;
import br.com.escalalouvor.availability.AvailabilityService;
import br.com.escalalouvor.dashboard.DashboardDtos.AdminDashboard;
import br.com.escalalouvor.dashboard.DashboardDtos.MusicianDashboard;
import br.com.escalalouvor.dashboard.DashboardDtos.Notice;
import br.com.escalalouvor.dashboard.DashboardDtos.OpenMonthStatus;
import br.com.escalalouvor.scale.ServiceDetailDtos.MyScaleEntry;
import br.com.escalalouvor.scale.ServiceDetailService;
import br.com.escalalouvor.schedule.ScheduleService;
import br.com.escalalouvor.schedule.WorshipServiceRepository;
import br.com.escalalouvor.user.Role;
import br.com.escalalouvor.user.UserRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.time.Month;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

    private static final Locale PT_BR = Locale.forLanguageTag("pt-BR");

    private final WorshipServiceRepository services;
    private final UserRepository users;
    private final AvailabilityService availabilityService;
    private final ScheduleService scheduleService;
    private final ServiceDetailService detailService;
    private final Clock clock;

    public DashboardService(WorshipServiceRepository services, UserRepository users,
            AvailabilityService availabilityService, ScheduleService scheduleService,
            ServiceDetailService detailService, Clock clock) {
        this.services = services;
        this.users = users;
        this.availabilityService = availabilityService;
        this.scheduleService = scheduleService;
        this.detailService = detailService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public AdminDashboard admin() {
        LocalDate today = LocalDate.now(clock);
        List<OpenMonthStatus> open = new ArrayList<>();
        // Músicos (distintos) que ainda não responderam algum mês aberto.
        java.util.Set<Long> pending = new java.util.HashSet<>();
        for (OpenMonth m : availabilityService.openMonths()) {
            MonthAvailabilityOverview overview = availabilityService.overview(m.year(), m.month());
            open.add(new OpenMonthStatus(m.year(), m.month(), overview.musiciansPending(), false));
            overview.musicians().stream()
                    .filter(mu -> mu.availableCount() + mu.unavailableCount() == 0)
                    .forEach(mu -> pending.add(mu.id()));
        }
        return new AdminDashboard(
                services.findUpcomingActive(today).stream().limit(6).map(scheduleService::toResponse).toList(),
                users.countByRole(Role.MUSICIAN), users.countByRoleAndActiveTrue(Role.MUSICIAN), pending.size(),
                services.countUpcomingUnpublished(today), open);
    }

    @Transactional(readOnly = true)
    public MusicianDashboard musician(Long userId) {
        List<MyScaleEntry> all = detailService.myUpcoming(userId);
        List<MyScaleEntry> pending = all.stream()
                .filter(e -> e.participation() == br.com.escalalouvor.scale.Participation.PENDING).toList();
        List<MyScaleEntry> scales = all.stream()
                .filter(e -> e.participation() == br.com.escalalouvor.scale.Participation.CONFIRMED).toList();
        List<OpenMonthStatus> open = new ArrayList<>();
        List<Notice> notices = new ArrayList<>();
        for (OpenMonth m : availabilityService.openMonths()) {
            MyMonthAvailability mine = availabilityService.myMonth(userId, m.year(), m.month());
            open.add(new OpenMonthStatus(m.year(), m.month(), 0, mine.responded()));
            String label = Month.of(m.month()).getDisplayName(TextStyle.FULL, PT_BR) + " de " + m.year();
            if (!mine.responded()) {
                notices.add(new Notice("warning",
                        "A disponibilidade de " + label + " está aberta e você ainda não respondeu."));
            } else {
                notices.add(new Notice("info", "Sua disponibilidade de " + label
                        + " foi registrada. Você pode alterá-la enquanto o prazo estiver aberto."));
            }
        }
        if (!pending.isEmpty()) {
            notices.add(0, new Notice("warning", pending.size() == 1
                    ? "Você foi escalado em um culto sem ter marcado disponibilidade. Confirme se vai participar."
                    : "Você foi escalado em " + pending.size() + " cultos sem ter marcado disponibilidade. Confirme se vai participar."));
        }
        if (scales.isEmpty() && pending.isEmpty()) {
            notices.add(new Notice("info", "Você ainda não está escalado em nenhum culto publicado."));
        }
        return new MusicianDashboard(scales.isEmpty() ? null : scales.get(0), scales, pending, open, notices);
    }
}
