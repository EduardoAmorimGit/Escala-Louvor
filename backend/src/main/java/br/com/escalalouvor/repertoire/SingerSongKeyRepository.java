package br.com.escalalouvor.repertoire;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SingerSongKeyRepository extends JpaRepository<SingerSongKey, SingerSongKey.Id> {

    @Query("select k from SingerSongKey k where k.id.songId in ?1")
    List<SingerSongKey> findBySongs(Collection<Long> songIds);
}
