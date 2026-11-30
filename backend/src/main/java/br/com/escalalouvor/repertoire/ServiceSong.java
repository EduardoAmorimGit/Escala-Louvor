package br.com.escalalouvor.repertoire;

import br.com.escalalouvor.schedule.WorshipService;
import br.com.escalalouvor.song.Song;
import br.com.escalalouvor.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.util.LinkedHashSet;
import java.util.Set;

/** Música no repertório de um culto, com tom, link e vocalistas próprios daquele culto. */
@Entity
@Table(name = "service_songs")
public class ServiceSong {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "service_id", nullable = false)
    private WorshipService service;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "song_id", nullable = false)
    private Song song;

    @Column(nullable = false)
    private int position;

    @Column(name = "song_key", length = 10)
    private String songKey;

    @Column(length = 500)
    private String link;

    @Column(length = 500)
    private String notes;

    @ManyToMany
    @JoinTable(name = "service_song_vocalists",
            joinColumns = @JoinColumn(name = "service_song_id"),
            inverseJoinColumns = @JoinColumn(name = "user_id"))
    private Set<User> vocalists = new LinkedHashSet<>();

    protected ServiceSong() {
    }

    public ServiceSong(WorshipService service, Song song, int position) {
        this.service = service;
        this.song = song;
        this.position = position;
    }

    public Long getId() { return id; }
    public WorshipService getService() { return service; }
    public Song getSong() { return song; }
    public int getPosition() { return position; }
    public String getSongKey() { return songKey; }
    public void setSongKey(String songKey) { this.songKey = songKey; }
    public String getLink() { return link; }
    public void setLink(String link) { this.link = link; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public Set<User> getVocalists() { return vocalists; }
}
