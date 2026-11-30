package br.com.escalalouvor.schedule;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface WorshipServiceRepository extends JpaRepository<WorshipService, Long> {

    @Query("select s from WorshipService s where s.monthSchedule.id = ?1 order by s.serviceDate, s.startTime")
    List<WorshipService> findByMonth(Long monthScheduleId);

    @Query("select s from WorshipService s where s.monthSchedule.id = ?1 and s.active = true"
            + " order by s.serviceDate, s.startTime")
    List<WorshipService> findActiveByMonth(Long monthScheduleId);

    @Query("select s from WorshipService s where s.active = true and s.serviceDate >= ?1"
            + " order by s.serviceDate, s.startTime")
    List<WorshipService> findUpcomingActive(LocalDate from);

    boolean existsByServiceDateAndStartTime(LocalDate date, java.time.LocalTime time);

    @Query("select count(s) from WorshipService s where s.active = true and s.serviceDate >= ?1"
            + " and s.scaleStatus = br.com.escalalouvor.schedule.ScaleStatus.DRAFT")
    long countUpcomingUnpublished(LocalDate from);
}
