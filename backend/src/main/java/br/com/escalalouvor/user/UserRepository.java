package br.com.escalalouvor.user;

import java.util.Optional;
import br.com.escalalouvor.band.Band;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, Long> {

    @Query("select u from User u where lower(u.email) = lower(?1)")
    Optional<User> findByEmailIgnoreCase(String email);

    @Query("select count(u) > 0 from User u where lower(u.email) = lower(?1)")
    boolean existsByEmailIgnoreCase(String email);

    @Query("select count(u) > 0 from User u where lower(u.email) = lower(?1) and u.id <> ?2")
    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    long countByRole(Role role);

    long countByRoleAndActiveTrue(Role role);

    long countByBandIdAndRole(Long bandId, Role role);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update User u set u.band = ?1 where u.band is null")
    int attachUsersWithoutBand(Band band);
}
