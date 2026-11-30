package br.com.escalalouvor.schedule;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MonthScheduleRepository extends JpaRepository<MonthSchedule, Long> {

    Optional<MonthSchedule> findByYearAndMonth(int year, int month);

    List<MonthSchedule> findByAvailabilityOpenTrueOrderByYearAscMonthAsc();
}
