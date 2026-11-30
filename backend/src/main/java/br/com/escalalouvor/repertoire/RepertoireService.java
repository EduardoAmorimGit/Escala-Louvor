package br.com.escalalouvor.repertoire;

import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.common.Links;
import br.com.escalalouvor.repertoire.RepertoireDtos.PersonRef;
import br.com.escalalouvor.repertoire.RepertoireDtos.RepertoireItem;
import br.com.escalalouvor.repertoire.RepertoireDtos.RepertoireItemRequest;
import br.com.escalalouvor.schedule.ScheduleService;
import br.com.escalalouvor.schedule.WorshipService;
import br.com.escalalouvor.song.Song;
import br.com.escalalouvor.song.SongRepository;
import br.com.escalalouvor.user.MusicianProfile;
import br.com.escalalouvor.user.MusicianProfileRepository;
import br.com.escalalouvor.user.User;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RepertoireService {

    private final ServiceSongRepository serviceSongs;
    private final SongRepository songs;
    private final MusicianProfileRepository profiles;
    private final ScheduleService scheduleService;

    public RepertoireService(ServiceSongRepository serviceSongs, SongRepository songs,
            MusicianProfileRepository profiles, ScheduleService scheduleService) {
        this.serviceSongs = serviceSongs;
        this.songs = songs;
        this.profiles = profiles;
        this.scheduleService = scheduleService;
    }

    @Transactional(readOnly = true)
    public List<RepertoireItem> list(Long serviceId) {
        scheduleService.get(serviceId);
        return serviceSongs.findByService(serviceId).stream().map(RepertoireService::toItem).toList();
    }

    /** Substitui o repertório: a ordem da lista define a ordem de execução. */
    @Transactional
    public List<RepertoireItem> save(Long serviceId, List<RepertoireItemRequest> items) {
        WorshipService service = scheduleService.get(serviceId);
        Map<Long, Song> songMap = songs.findAllById(items.stream().map(RepertoireItemRequest::songId).toList())
                .stream().collect(Collectors.toMap(Song::getId, Function.identity()));
        Map<Long, User> vocalists = profiles.findActiveWithDetails().stream()
                .filter(MusicianProfile::isSingsVocal)
                .collect(Collectors.toMap(p -> p.getUser().getId(), MusicianProfile::getUser));
        // Quem já estava como vocalista neste culto continua aceito, mesmo se foi desativado depois.
        for (ServiceSong existing : serviceSongs.findByService(serviceId)) {
            existing.getVocalists().forEach(u -> vocalists.putIfAbsent(u.getId(), u));
        }

        for (RepertoireItemRequest item : items) {
            if (!songMap.containsKey(item.songId())) {
                throw ApiException.badRequest("Uma das músicas selecionadas não existe mais no banco de músicas.");
            }
            if (item.vocalistIds() != null) {
                for (Long id : item.vocalistIds()) {
                    if (!vocalists.containsKey(id)) {
                        throw ApiException.badRequest("Selecione apenas músicos ativos que participam do vocal.");
                    }
                }
            }
            Links.validate(item.link());
        }

        serviceSongs.deleteByService(serviceId);
        WorshipService managed = scheduleService.get(service.getId());
        int position = 1;
        for (RepertoireItemRequest item : items) {
            ServiceSong entry = new ServiceSong(managed, songMap.get(item.songId()), position++);
            entry.setSongKey(blankToNull(item.key()));
            entry.setLink(blankToNull(item.link()));
            entry.setNotes(blankToNull(item.notes()));
            if (item.vocalistIds() != null) {
                for (Long id : new HashSet<>(item.vocalistIds())) {
                    entry.getVocalists().add(vocalists.get(id));
                }
            }
            serviceSongs.save(entry);
        }
        serviceSongs.flush();
        return list(serviceId);
    }

    public static RepertoireItem toItem(ServiceSong entry) {
        Song song = entry.getSong();
        List<PersonRef> vocalists = entry.getVocalists().stream()
                .sorted(Comparator.comparing(User::getFullName))
                .map(u -> new PersonRef(u.getId(), u.getFullName()))
                .toList();
        String key = entry.getSongKey() != null ? entry.getSongKey() : song.getOriginalKey();
        String link = entry.getLink() != null ? entry.getLink() : song.getLink();
        return new RepertoireItem(entry.getId(), entry.getPosition(), song.getId(), song.getTitle(), song.getArtist(),
                song.getOriginalKey(), key, link, entry.getNotes(), vocalists);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

}
