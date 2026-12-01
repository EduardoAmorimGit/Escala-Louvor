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
    private final br.com.escalalouvor.repertoire.RepertoireService repertoireService;
    private final br.com.escalalouvor.user.UserRepository users;
    private final br.com.escalalouvor.user.MusicianProfileRepository profiles;

    public SongService(SongRepository songs, ServiceSongRepository serviceSongs,
            br.com.escalalouvor.repertoire.RepertoireService repertoireService,
            br.com.escalalouvor.user.UserRepository users, br.com.escalalouvor.user.MusicianProfileRepository profiles) {
        this.songs = songs;
        this.serviceSongs = serviceSongs;
        this.repertoireService = repertoireService;
        this.users = users;
        this.profiles = profiles;
    }

    /** Músicas com o tom de cada cantor. */
    @Transactional(readOnly = true)
    public List<SongResponse> search(String query) {
        String q = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        List<Song> found = songs.search(q);
        var book = repertoireService.keyBook(found.stream().map(Song::getId).toList());
        java.util.Map<Long, String> names = new java.util.HashMap<>();
        users.findAllById(book.keySet().stream().map(k -> k.getUserId()).distinct().toList())
                .forEach(u -> names.put(u.getId(), u.getFullName()));
        return found.stream().map(song -> SongResponse.of(song, book.entrySet().stream()
                        .filter(e -> e.getKey().getSongId().equals(song.getId()))
                        .map(e -> new SongDtos.SingerKeyRef(e.getKey().getUserId(),
                                names.getOrDefault(e.getKey().getUserId(), "Cantor"), e.getValue()))
                        .sorted(java.util.Comparator.comparing(SongDtos.SingerKeyRef::fullName))
                        .toList()))
                .toList();
    }

    /** Define ou remove (tom vazio) o tom de um cantor nesta música. */
    @Transactional
    public void setSingerKey(Long songId, Long userId, String key) {
        get(songId);
        boolean sings = profiles.findByUserId(userId).map(p -> p.isSingsVocal()).orElse(false);
        if (key != null && !key.isBlank() && !sings) {
            throw ApiException.badRequest("Só músicos com Vocal nas habilidades podem ter tom cadastrado.");
        }
        repertoireService.setSingerKey(songId, userId, key);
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
        song.setOriginalKey(br.com.escalalouvor.common.MusicalKeys.clean(request.originalKey()));
        song.setLink(blankToNull(request.link()));
        song.setNotes(blankToNull(request.notes()));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
