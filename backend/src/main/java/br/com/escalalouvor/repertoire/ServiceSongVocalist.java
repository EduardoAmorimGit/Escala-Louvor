package br.com.escalalouvor.repertoire;

import br.com.escalalouvor.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.util.Objects;

/** Quem canta uma música do repertório e em qual tom. */
@Entity
@Table(name = "service_song_vocalists")
public class ServiceSongVocalist {

    @Embeddable
    public static class Id implements Serializable {

        @Column(name = "service_song_id")
        private Long serviceSongId;

        @Column(name = "user_id")
        private Long userId;

        protected Id() {
        }

        Id(Long serviceSongId, Long userId) {
            this.serviceSongId = serviceSongId;
            this.userId = userId;
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Id other && Objects.equals(serviceSongId, other.serviceSongId)
                    && Objects.equals(userId, other.userId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(serviceSongId, userId);
        }
    }

    @EmbeddedId
    private Id id = new Id();

    @MapsId("serviceSongId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "service_song_id")
    private ServiceSong serviceSong;

    @MapsId("userId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "song_key", length = 10)
    private String songKey;

    protected ServiceSongVocalist() {
    }

    ServiceSongVocalist(ServiceSong serviceSong, User user, String songKey) {
        this.serviceSong = serviceSong;
        this.user = user;
        this.songKey = songKey;
    }

    public ServiceSong getServiceSong() { return serviceSong; }
    public User getUser() { return user; }
    public String getSongKey() { return songKey; }
    public void setSongKey(String songKey) { this.songKey = songKey; }
}
