package br.com.escalalouvor.availability;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface AvailabilityRepository extends JpaRepository<Availability, Long> {

    @Query("select a from Availability a where a.user.id = ?1 and a.service.id in ?2")
    List<Availability> findByUserAndServices(Long userId, Collection<Long> serviceIds);

    @Query("select a from Availability a join fetch a.user where a.service.id = ?1")
    List<Availability> findByService(Long serviceId);

    @Query("select a from Availability a where a.service.id in ?1")
    List<Availability> findByServices(Collection<Long> serviceIds);
}
