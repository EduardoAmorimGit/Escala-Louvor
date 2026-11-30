package br.com.escalalouvor.user;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface MusicianProfileRepository extends JpaRepository<MusicianProfile, Long> {

    @EntityGraph(attributePaths = {"user", "instruments"})
    Optional<MusicianProfile> findByUserId(Long userId);

    @EntityGraph(attributePaths = {"user", "instruments"})
    @Query("select p from MusicianProfile p order by lower(p.user.fullName)")
    List<MusicianProfile> findAllWithDetails();

    @EntityGraph(attributePaths = {"user", "instruments"})
    @Query("select p from MusicianProfile p where p.user.active = true order by lower(p.user.fullName)")
    List<MusicianProfile> findActiveWithDetails();

    @Query("select count(p) > 0 from MusicianProfile p join p.instruments i where i.id = ?1")
    boolean existsByInstrumentId(Long instrumentId);
}
