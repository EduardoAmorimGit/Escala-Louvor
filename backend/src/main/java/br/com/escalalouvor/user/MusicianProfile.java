package br.com.escalalouvor.user;

import br.com.escalalouvor.instrument.Instrument;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "musician_profiles")
public class MusicianProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "sings_vocal", nullable = false)
    private boolean singsVocal;

    @Column(length = 30)
    private String phone;

    @ManyToMany
    @JoinTable(name = "musician_instruments",
            joinColumns = @JoinColumn(name = "musician_profile_id"),
            inverseJoinColumns = @JoinColumn(name = "instrument_id"))
    private Set<Instrument> instruments = new HashSet<>();

    protected MusicianProfile() {
    }

    public MusicianProfile(User user) {
        this.user = user;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public boolean isSingsVocal() { return singsVocal; }
    public void setSingsVocal(boolean singsVocal) { this.singsVocal = singsVocal; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public Set<Instrument> getInstruments() { return instruments; }

    public void replaceInstruments(Set<Instrument> newInstruments) {
        instruments.clear();
        instruments.addAll(newInstruments);
    }

    public boolean plays(Long instrumentId) {
        return instruments.stream().anyMatch(i -> i.getId().equals(instrumentId));
    }
}
