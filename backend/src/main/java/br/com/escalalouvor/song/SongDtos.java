package br.com.escalalouvor.song;

import jakarta.validation.constraints.NotBlank;
import java.util.List;
import jakarta.validation.constraints.Size;

public final class SongDtos {

    private SongDtos() {
    }

    /** Tom de um cantor nesta música. */
    public record SingerKeyRef(Long userId, String fullName, String key) {
    }

    public record SongResponse(Long id, String title, String artist, String originalKey, String link, String notes,
            List<SingerKeyRef> singerKeys) {
        public static SongResponse of(Song song) {
            return of(song, List.of());
        }

        public static SongResponse of(Song song, List<SingerKeyRef> singerKeys) {
            return new SongResponse(song.getId(), song.getTitle(), song.getArtist(), song.getOriginalKey(),
                    song.getLink(), song.getNotes(), singerKeys);
        }
    }

    public record SingerKeyRequest(@jakarta.validation.constraints.Size(max = 10, message = "Tom muito longo.") String key) {
    }

    public record SongRequest(
            @NotBlank(message = "Informe o nome da música.") @Size(max = 150, message = "Nome muito longo.") String title,
            @Size(max = 120, message = "Artista muito longo.") String artist,
            @Size(max = 10, message = "Tom muito longo.") String originalKey,
            @Size(max = 500, message = "Link muito longo.") String link,
            @Size(max = 500, message = "Observações muito longas.") String notes) {
    }
}
