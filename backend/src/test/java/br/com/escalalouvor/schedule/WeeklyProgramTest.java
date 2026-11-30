package br.com.escalalouvor.schedule;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.List;
import org.junit.jupiter.api.Test;

class WeeklyProgramTest {

    @Test
    void janeiroDe2027TemTodosOsSabadosDomingosETercasNosHorariosOficiais() {
        List<WeeklyProgram.PlannedService> plan = WeeklyProgram.plan(YearMonth.of(2027, 1));

        // 5 sábados, 5 domingos (2 cultos cada) e 4 terças = 19 cultos.
        assertThat(plan).hasSize(19);
        assertThat(plan.subList(0, 4)).extracting(WeeklyProgram.PlannedService::date, WeeklyProgram.PlannedService::time)
                .containsExactly(
                        org.assertj.core.groups.Tuple.tuple(LocalDate.of(2027, 1, 2), LocalTime.of(18, 0)),
                        org.assertj.core.groups.Tuple.tuple(LocalDate.of(2027, 1, 3), LocalTime.of(10, 0)),
                        org.assertj.core.groups.Tuple.tuple(LocalDate.of(2027, 1, 3), LocalTime.of(18, 0)),
                        org.assertj.core.groups.Tuple.tuple(LocalDate.of(2027, 1, 5), LocalTime.of(20, 0)));
    }

    @Test
    void cadaCultoCaiNoDiaEHorarioDaProgramacao() {
        for (int month = 1; month <= 12; month++) {
            for (WeeklyProgram.PlannedService s : WeeklyProgram.plan(YearMonth.of(2026, month))) {
                DayOfWeek day = s.date().getDayOfWeek();
                switch (day) {
                    case SATURDAY -> assertThat(s.time()).isEqualTo(LocalTime.of(18, 0));
                    case SUNDAY -> assertThat(s.time()).isIn(LocalTime.of(10, 0), LocalTime.of(18, 0));
                    case TUESDAY -> assertThat(s.time()).isEqualTo(LocalTime.of(20, 0));
                    default -> throw new AssertionError("Culto em dia fora da programação: " + s);
                }
            }
        }
    }

    @Test
    void todoDomingoTemDoisCultos() {
        List<WeeklyProgram.PlannedService> plan = WeeklyProgram.plan(YearMonth.of(2026, 12));
        long sundays = plan.stream().filter(s -> s.date().getDayOfWeek() == DayOfWeek.SUNDAY).count();
        assertThat(sundays).isEqualTo(8);
        assertThat(plan).hasSize(17);
    }
}
