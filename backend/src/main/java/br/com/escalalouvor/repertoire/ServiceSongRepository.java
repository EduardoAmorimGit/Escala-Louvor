package br.com.escalalouvor.repertoire;

import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface ServiceSongRepository extends JpaRepository<ServiceSong, Long> {

    @EntityGraph(attributePaths = {"song", "vocalists", "vocalists.user"})
    @Query("select ss from ServiceSong ss where ss.service.id = ?1 order by ss.position, ss.id")
    List<ServiceSong> findByService(Long serviceId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from ServiceSong ss where ss.service.id = ?1")
    void deleteByService(Long serviceId);

    @Query("select count(ss) > 0 from ServiceSong ss where ss.song.id = ?1")
    boolean existsBySong(Long songId);

    @Query("select count(ss) from ServiceSong ss where ss.service.id = ?1")
    long countByService(Long serviceId);
}
