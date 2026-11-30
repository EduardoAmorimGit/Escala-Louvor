package br.com.escalalouvor.repertoire;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.Instant;
import java.util.Objects;

/** Último tom em que um cantor fez uma música. */
@Entity
@Table(name = "singer_song_keys")
public class SingerSongKey {

    @Embeddable
    public static class Id implements Serializable {

        @Column(name = "song_id")
        private Long songId;

        @Column(name = "user_id")
        private Long userId;

        protected Id() {
        }

        public Id(Long songId, Long userId) {
            this.songId = songId;
            this.userId = userId;
        }

        public Long getSongId() { return songId; }
        public Long getUserId() { return userId; }

        @Override
        public boolean equals(Object o) {
            return o instanceof Id other && Objects.equals(songId, other.songId) && Objects.equals(userId, other.userId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(songId, userId);
        }
    }

    @EmbeddedId
    private Id id;

    @Column(name = "song_key", nullable = false, length = 10)
    private String songKey;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected SingerSongKey() {
    }

    public SingerSongKey(Long songId, Long userId, String songKey) {
        this.id = new Id(songId, userId);
        this.songKey = songKey;
    }

    @PrePersist
    @PreUpdate
    void touch() {
        updatedAt = Instant.now();
    }

    public Id getId() { return id; }
    public String getSongKey() { return songKey; }
    public void setSongKey(String songKey) { this.songKey = songKey; }
}
