package br.com.escalalouvor.schedule;

import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public final class ScheduleDtos {

    private ScheduleDtos() {
    }

    public record ServiceResponse(Long id, LocalDate date, LocalTime time, String dayOfWeek, String dayLabel,
            String description, String notes, boolean active, ScaleStatus scaleStatus, Instant publishedAt,
            long assignmentCount, long songCount) {

        public static ServiceResponse of(WorshipService s, long assignmentCount, long songCount) {
            return new ServiceResponse(s.getId(), s.getServiceDate(), s.getStartTime(), s.getDayOfWeek().name(),
                    DayLabels.of(s.getDayOfWeek()), s.getDescription(), s.getNotes(), s.isActive(),
                    s.getScaleStatus(), s.getPublishedAt(), assignmentCount, songCount);
        }
    }

    public record MonthResponse(int year, int month, boolean generated, boolean availabilityOpen,
            long activeCount, long inactiveCount, List<ServiceResponse> services) {
    }

    public record GenerateResponse(int created, int skipped, MonthResponse month) {
    }

    public record AvailabilityWindowRequest(@jakarta.validation.constraints.NotNull(message = "Informe se o período fica aberto.") Boolean open) {
    }

    public record ServiceUpdateRequest(
            @Size(min = 1, max = 120, message = "A descrição deve ter até 120 caracteres.") String description,
            @Size(max = 500, message = "As observações devem ter até 500 caracteres.") String notes,
            Boolean active) {
    }
}
