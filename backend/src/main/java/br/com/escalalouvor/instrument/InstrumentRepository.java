package br.com.escalalouvor.instrument;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface InstrumentRepository extends JpaRepository<Instrument, Long> {

    List<Instrument> findAllByOrderByDisplayOrderAscNameAsc();

    List<Instrument> findByActiveTrueOrderByDisplayOrderAscNameAsc();

    @Query("select count(i) > 0 from Instrument i where lower(i.name) = lower(?1) and (?2 is null or i.id <> ?2)")
    boolean existsByNameIgnoringId(String name, Long ignoreId);
}
