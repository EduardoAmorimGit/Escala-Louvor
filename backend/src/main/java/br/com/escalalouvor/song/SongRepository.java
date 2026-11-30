package br.com.escalalouvor.song;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SongRepository extends JpaRepository<Song, Long> {

    @Query("select s from Song s where ?1 = '' or lower(s.title) like concat('%', ?1, '%')"
            + " or lower(coalesce(s.artist, '')) like concat('%', ?1, '%') order by lower(s.title)")
    List<Song> search(String lowerQuery);
}
