package br.com.escalalouvor.availability;

import br.com.escalalouvor.instrument.InstrumentDtos.InstrumentRef;
import br.com.escalalouvor.schedule.ScheduleDtos.ServiceResponse;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public final class AvailabilityDtos {

    private AvailabilityDtos() {
    }

    public record OpenMonth(int year, int month) {
    }

    /** available: true = disponível, false = indisponível, null = ainda não respondeu. */
    public record MyServiceAvailability(Long serviceId, LocalDate date, LocalTime time, String dayLabel,
            String description, Boolean available) {
    }

    public record MyMonthAvailability(int year, int month, boolean open, boolean responded, Instant lastUpdate,
            List<MyServiceAvailability> services) {
    }

    public record SaveAvailabilityRequest(
            @NotNull(message = "Informe os cultos selecionados.")
            @jakarta.validation.constraints.Size(max = 200, message = "Seleção inválida.")
            List<@NotNull(message = "Culto inválido.") Long> availableServiceIds) {
    }

    public record MusicianAvailability(Long id, String fullName, List<InstrumentRef> instruments,
            AvailabilityStatus status) {
    }

    public record SkillGroup(Long instrumentId, String name, List<MusicianAvailability> musicians) {
    }

    public record ServiceAvailabilityResponse(ServiceResponse service, List<SkillGroup> availableBySkill,
            List<MusicianAvailability> musicians, long availableCount, long unavailableCount, long pendingCount) {
    }

    public record ServiceSummary(ServiceResponse service, long availableCount, long unavailableCount,
            long pendingCount) {
    }

    public record MusicianResponseSummary(Long id, String fullName, long availableCount, long unavailableCount,
            long pendingCount) {
    }

    public record MonthAvailabilityOverview(int year, int month, boolean generated, boolean availabilityOpen,
            long activeMusicians, long musiciansPending, List<ServiceSummary> services,
            List<MusicianResponseSummary> musicians) {
    }
}
