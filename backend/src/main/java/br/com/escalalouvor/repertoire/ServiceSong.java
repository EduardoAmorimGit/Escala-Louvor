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
import jakarta.persistence.CascadeType;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import java.util.ArrayList;
import java.util.List;

/** Música no repertório de um culto, com link, observações e os cantores (cada um no seu tom). */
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

    @OneToMany(mappedBy = "serviceSong", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ServiceSongVocalist> vocalists = new ArrayList<>();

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
    public List<ServiceSongVocalist> getVocalists() { return vocalists; }

    public void addVocalist(User user, String key) {
        vocalists.add(new ServiceSongVocalist(this, user, key));
    }
}
