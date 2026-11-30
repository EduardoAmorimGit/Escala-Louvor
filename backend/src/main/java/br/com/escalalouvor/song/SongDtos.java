package br.com.escalalouvor.song;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class SongDtos {

    private SongDtos() {
    }

    public record SongResponse(Long id, String title, String artist, String originalKey, String link, String notes) {
        public static SongResponse of(Song song) {
            return new SongResponse(song.getId(), song.getTitle(), song.getArtist(), song.getOriginalKey(),
                    song.getLink(), song.getNotes());
        }
    }

    public record SongRequest(
            @NotBlank(message = "Informe o nome da música.") @Size(max = 150, message = "Nome muito longo.") String title,
            @Size(max = 120, message = "Artista muito longo.") String artist,
            @Size(max = 10, message = "Tom muito longo.") String originalKey,
            @Size(max = 500, message = "Link muito longo.") String link,
            @Size(max = 500, message = "Observações muito longas.") String notes) {
    }
}
