package br.com.escalalouvor.scale;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface ScaleAssignmentRepository extends JpaRepository<ScaleAssignment, Long> {

    @Query("select a from ScaleAssignment a join fetch a.user left join fetch a.instrument"
            + " where a.service.id = ?1 order by a.position, a.id")
    List<ScaleAssignment> findByService(Long serviceId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from ScaleAssignment a where a.service.id = ?1")
    void deleteByService(Long serviceId);

    @Query("select count(a) > 0 from ScaleAssignment a where a.service.id = ?1 and a.user.id = ?2")
    boolean isAssigned(Long serviceId, Long userId);

    @Query("select a from ScaleAssignment a join fetch a.service s left join fetch a.instrument"
            + " where a.user.id = ?1 and s.active = true"
            + " and s.scaleStatus = br.com.escalalouvor.schedule.ScaleStatus.PUBLISHED"
            + " and s.serviceDate >= ?2 order by s.serviceDate, s.startTime")
    List<ScaleAssignment> findPublishedUpcomingForUser(Long userId, LocalDate from);

    @Query("select a from ScaleAssignment a join fetch a.service s join fetch a.instrument"
            + " where a.user.id = ?1 and s.monthSchedule.id = ?2")
    List<ScaleAssignment> findForUserInMonth(Long userId, Long monthScheduleId);

    @Query("select count(a) from ScaleAssignment a where a.service.id = ?1")
    long countByService(Long serviceId);
}
