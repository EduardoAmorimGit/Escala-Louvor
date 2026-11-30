package br.com.escalalouvor.band;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BandRepository extends JpaRepository<Band, Long> {

    Optional<Band> findFirstByOrderByIdAsc();

    Optional<Band> findByInviteCode(String inviteCode);
}
