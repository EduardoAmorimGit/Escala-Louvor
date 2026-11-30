package br.com.escalalouvor.song;

import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.common.Links;
import br.com.escalalouvor.repertoire.ServiceSongRepository;
import br.com.escalalouvor.song.SongDtos.SongRequest;
import br.com.escalalouvor.song.SongDtos.SongResponse;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SongService {

    private final SongRepository songs;
    private final ServiceSongRepository serviceSongs;

    public SongService(SongRepository songs, ServiceSongRepository serviceSongs) {
        this.songs = songs;
        this.serviceSongs = serviceSongs;
    }

    @Transactional(readOnly = true)
    public List<SongResponse> search(String query) {
        String q = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        return songs.search(q).stream().map(SongResponse::of).toList();
    }

    @Transactional
    public SongResponse create(SongRequest request) {
        Song song = new Song(request.title().trim());
        apply(song, request);
        return SongResponse.of(songs.save(song));
    }

    @Transactional
    public SongResponse update(Long id, SongRequest request) {
        Song song = get(id);
        song.setTitle(request.title().trim());
        apply(song, request);
        return SongResponse.of(song);
    }

    @Transactional
    public void delete(Long id) {
        Song song = get(id);
        if (serviceSongs.existsBySong(id)) {
            throw ApiException.conflict("Esta música está em um ou mais repertórios. Remova-a dos repertórios antes de excluir.");
        }
        songs.delete(song);
    }

    private Song get(Long id) {
        return songs.findById(id).orElseThrow(() -> ApiException.notFound("Música não encontrada."));
    }

    private static void apply(Song song, SongRequest request) {
        Links.validate(request.link());
        song.setArtist(blankToNull(request.artist()));
        song.setOriginalKey(blankToNull(request.originalKey()));
        song.setLink(blankToNull(request.link()));
        song.setNotes(blankToNull(request.notes()));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
