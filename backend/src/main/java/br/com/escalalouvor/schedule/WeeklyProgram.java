package br.com.escalalouvor.schedule;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Programação semanal oficial da igreja e o cálculo das datas de culto de um mês.
 * Sábado 18:00, domingo 10:00 e 18:00, terça-feira 20:00.
 */
public final class WeeklyProgram {

    public record Slot(DayOfWeek dayOfWeek, LocalTime time, String description) {
    }

    public record PlannedService(LocalDate date, LocalTime time, String description) {
    }

    public static final List<Slot> DEFAULT_SLOTS = List.of(
            new Slot(DayOfWeek.SATURDAY, LocalTime.of(18, 0), "Culto de Sábado"),
            new Slot(DayOfWeek.SUNDAY, LocalTime.of(10, 0), "Culto de Domingo — Manhã"),
            new Slot(DayOfWeek.SUNDAY, LocalTime.of(18, 0), "Culto de Domingo — Noite"),
            new Slot(DayOfWeek.TUESDAY, LocalTime.of(20, 0), "Culto de Terça-feira"));

    private WeeklyProgram() {
    }

    /** Todas as datas e horários de culto do mês, em ordem cronológica. */
    public static List<PlannedService> plan(YearMonth month) {
        return plan(month, DEFAULT_SLOTS);
    }

    static List<PlannedService> plan(YearMonth month, List<Slot> slots) {
        List<PlannedService> planned = new ArrayList<>();
        for (int day = 1; day <= month.lengthOfMonth(); day++) {
            LocalDate date = month.atDay(day);
            for (Slot slot : slots) {
                if (slot.dayOfWeek() == date.getDayOfWeek()) {
                    planned.add(new PlannedService(date, slot.time(), slot.description()));
                }
            }
        }
        planned.sort(Comparator.comparing(PlannedService::date).thenComparing(PlannedService::time));
        return planned;
    }
}
