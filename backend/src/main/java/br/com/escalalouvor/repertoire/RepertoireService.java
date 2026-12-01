package br.com.escalalouvor.repertoire;

import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.common.Links;
import br.com.escalalouvor.common.MusicalKeys;
import br.com.escalalouvor.repertoire.RepertoireDtos.RepertoireItem;
import br.com.escalalouvor.repertoire.RepertoireDtos.RepertoireItemRequest;
import br.com.escalalouvor.repertoire.RepertoireDtos.SingerKey;
import br.com.escalalouvor.repertoire.RepertoireDtos.VocalistRef;
import br.com.escalalouvor.repertoire.RepertoireDtos.VocalistRequest;
import br.com.escalalouvor.schedule.ScheduleService;
import br.com.escalalouvor.schedule.WorshipService;
import br.com.escalalouvor.song.Song;
import br.com.escalalouvor.song.SongRepository;
import br.com.escalalouvor.user.MusicianProfile;
import br.com.escalalouvor.user.MusicianProfileRepository;
import br.com.escalalouvor.user.User;
import java.util.Comparator;
import java.util.HashMap;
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
    private final SingerSongKeyRepository singerKeys;
    private final br.com.escalalouvor.availability.AvailabilityRepository availabilities;

    public RepertoireService(ServiceSongRepository serviceSongs, SongRepository songs,
            MusicianProfileRepository profiles, ScheduleService scheduleService, SingerSongKeyRepository singerKeys,
            br.com.escalalouvor.availability.AvailabilityRepository availabilities) {
        this.serviceSongs = serviceSongs;
        this.songs = songs;
        this.profiles = profiles;
        this.scheduleService = scheduleService;
        this.singerKeys = singerKeys;
        this.availabilities = availabilities;
    }

    @Transactional(readOnly = true)
    public List<RepertoireItem> list(Long serviceId) {
        scheduleService.get(serviceId);
        return items(serviceId);
    }

    /** Repertório do culto com o tom de cada cantor vindo do banco de músicas. */
    @Transactional(readOnly = true)
    public List<RepertoireItem> items(Long serviceId) {
        List<ServiceSong> entries = serviceSongs.findByService(serviceId);
        Map<SingerSongKey.Id, String> bank = keyBook(entries.stream().map(e -> e.getSong().getId()).toList());
        return entries.stream().map(e -> toItem(e, bank)).toList();
    }

    /** Tons de cada cantor nas músicas informadas ("banco de tons"). */
    @Transactional(readOnly = true)
    public Map<SingerSongKey.Id, String> keyBook(java.util.Collection<Long> songIds) {
        if (songIds.isEmpty()) {
            return Map.of();
        }
        return singerKeys.findBySongs(songIds).stream()
                .collect(Collectors.toMap(SingerSongKey::getId, SingerSongKey::getSongKey));
    }

    /** O líder define (ou remove, com tom vazio) o tom de um cantor numa música. */
    @Transactional
    public void setSingerKey(Long songId, Long userId, String key) {
        SingerSongKey.Id id = new SingerSongKey.Id(songId, userId);
        String clean = MusicalKeys.clean(key);
        if (clean == null) {
            singerKeys.findById(id).ifPresent(singerKeys::delete);
            return;
        }
        Map<SingerSongKey.Id, SingerSongKey> known = new HashMap<>();
        singerKeys.findById(id).ifPresent(k -> known.put(id, k));
        remember(known, id, clean);
    }

    /** Últimos tons memorizados (para preencher o tom ao escolher um cantor). */
    @Transactional(readOnly = true)
    public List<SingerKey> singerKeys() {
        return singerKeys.findAll().stream()
                .map(k -> new SingerKey(k.getId().getSongId(), k.getId().getUserId(), k.getSongKey()))
                .toList();
    }

    /**
     * Substitui o repertório: a ordem da lista define a ordem de execução. O tom de cada cantor é
     * memorizado para a próxima vez; sem tom informado, usa o último tom memorizado do cantor.
     */
    @Transactional
    public List<RepertoireItem> save(Long serviceId, List<RepertoireItemRequest> items) {
        WorshipService service = scheduleService.get(serviceId);
        Map<Long, Song> songMap = songs.findAllById(items.stream().map(RepertoireItemRequest::songId).toList())
                .stream().collect(Collectors.toMap(Song::getId, Function.identity()));
        // Pode cantar quem tem Vocal, está ativo e marcou disponibilidade para este culto.
        Set<Long> availableIds = availabilities.findByService(serviceId).stream()
                .filter(a -> a.isAvailable())
                .map(a -> a.getUser().getId())
                .collect(Collectors.toSet());
        Map<Long, User> vocalists = profiles.findActiveWithDetails().stream()
                .filter(MusicianProfile::isSingsVocal)
                .filter(p -> availableIds.contains(p.getUser().getId()))
                .collect(Collectors.toMap(p -> p.getUser().getId(), MusicianProfile::getUser));
        // Quem já estava como cantor neste culto continua aceito, mesmo se foi desativado depois.
        for (ServiceSong existing : serviceSongs.findByService(serviceId)) {
            existing.getVocalists().forEach(v -> vocalists.putIfAbsent(v.getUser().getId(), v.getUser()));
        }

        Set<Long> songsInRepertoire = new HashSet<>();
        for (RepertoireItemRequest item : items) {
            if (!songsInRepertoire.add(item.songId())) {
                String title = songMap.containsKey(item.songId()) ? songMap.get(item.songId()).getTitle() : "Uma música";
                throw ApiException.badRequest("“" + title + "” já está neste repertório. Cada música entra uma vez por culto.");
            }
            if (!songMap.containsKey(item.songId())) {
                throw ApiException.badRequest("Uma das músicas selecionadas não existe mais no banco de músicas.");
            }
            if (vocalistsOf(item).size() > 1) {
                throw ApiException.badRequest("Escolha apenas um cantor por música.");
            }
            Set<Long> seen = new HashSet<>();
            for (VocalistRequest v : vocalistsOf(item)) {
                if (!vocalists.containsKey(v.userId())) {
                    throw ApiException.badRequest("Escolha um cantor que tenha Vocal e marcou disponibilidade para este culto.");
                }
                if (!seen.add(v.userId())) {
                    throw ApiException.badRequest("O mesmo cantor foi escolhido duas vezes na mesma música.");
                }
            }
            Links.validate(item.link());
            // Tons inválidos são recusados antes de alterar qualquer coisa.
            MusicalKeys.clean(item.key());
            vocalistsOf(item).forEach(v -> MusicalKeys.clean(v.key()));
        }

        serviceSongs.deleteByService(serviceId);
        // Carregado depois da exclusão em lote, que limpa o contexto de persistência.
        Map<SingerSongKey.Id, SingerSongKey> remembered = new HashMap<>();
        singerKeys.findBySongs(songMap.keySet()).forEach(k -> remembered.put(k.getId(), k));
        WorshipService managed = scheduleService.get(service.getId());
        int position = 1;
        for (RepertoireItemRequest item : items) {
            Song song = songMap.get(item.songId());
            ServiceSong entry = new ServiceSong(managed, song, position++);
            entry.setLink(blankToNull(item.link()));
            entry.setNotes(blankToNull(item.notes()));
            List<VocalistRequest> singers = vocalistsOf(item);
            // Um cantor por música: o tom da música é o tom desse cantor no banco de músicas.
            // Um tom informado aqui vira o tom do cantor nesta música.
            String key = MusicalKeys.clean(item.key());
            if (singers.size() == 1) {
                VocalistRequest solo = singers.get(0);
                SingerSongKey.Id id = new SingerSongKey.Id(song.getId(), solo.userId());
                if (key == null) {
                    key = MusicalKeys.clean(solo.key());
                }
                if (key == null && remembered.containsKey(id)) {
                    key = remembered.get(id).getSongKey();
                }
                if (key != null) {
                    remember(remembered, id, key);
                }
            }
            entry.setSongKey(key);
            for (VocalistRequest v : singers) {
                entry.addVocalist(vocalists.get(v.userId()), key);
            }
            serviceSongs.save(entry);
        }
        serviceSongs.flush();
        return items(serviceId);
    }

    /** O próprio cantor altera o tom em que canta uma música deste culto. */
    @Transactional
    public void changeOwnKey(Long serviceId, Long entryId, Long userId, String key) {
        ServiceSong entry = serviceSongs.findById(entryId)
                .filter(e -> e.getService().getId().equals(serviceId))
                .orElseThrow(() -> ApiException.notFound("Música não encontrada neste culto."));
        ServiceSongVocalist mine = entry.getVocalists().stream()
                .filter(v -> v.getUser().getId().equals(userId))
                .findFirst()
                .orElseThrow(() -> ApiException.forbidden("Você só pode alterar o tom das músicas que você canta."));
        String clean = MusicalKeys.clean(key);
        if (clean == null) {
            throw ApiException.badRequest("Escolha um tom.");
        }
        mine.setSongKey(clean);
        entry.setSongKey(clean);
        SingerSongKey.Id id = new SingerSongKey.Id(entry.getSong().getId(), userId);
        Map<SingerSongKey.Id, SingerSongKey> known = new HashMap<>();
        singerKeys.findById(id).ifPresent(k -> known.put(id, k));
        remember(known, id, clean);
    }

    private void remember(Map<SingerSongKey.Id, SingerSongKey> known, SingerSongKey.Id id, String key) {
        SingerSongKey existing = known.get(id);
        if (existing != null) {
            existing.setSongKey(key);
        } else {
            known.put(id, singerKeys.save(new SingerSongKey(id.getSongId(), id.getUserId(), key)));
        }
    }

    private static List<VocalistRequest> vocalistsOf(RepertoireItemRequest item) {
        return item.vocalists() == null ? List.of() : item.vocalists();
    }

    static RepertoireItem toItem(ServiceSong entry, Map<SingerSongKey.Id, String> bank) {
        Song song = entry.getSong();
        List<ServiceSongVocalist> singers = entry.getVocalists();
        // Tom da música no culto: solo = tom do cantor no banco; dueto (ou sem cantor) = tom do culto.
        String key;
        if (singers.size() == 1) {
            key = bank.get(new SingerSongKey.Id(song.getId(), singers.get(0).getUser().getId()));
            if (key == null) {
                key = entry.getSongKey();
            }
        } else {
            key = entry.getSongKey();
        }
        if (key == null) {
            key = song.getOriginalKey();
        }
        String songKey = key;
        List<VocalistRef> vocalists = singers.stream()
                .sorted(Comparator.comparing(v -> v.getUser().getFullName()))
                .map(v -> new VocalistRef(v.getUser().getId(), v.getUser().getFullName(), songKey))
                .toList();
        String link = entry.getLink() != null ? entry.getLink() : song.getLink();
        return new RepertoireItem(entry.getId(), entry.getPosition(), song.getId(), song.getTitle(), song.getArtist(),
                song.getOriginalKey(), key, link, entry.getNotes(), vocalists);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
