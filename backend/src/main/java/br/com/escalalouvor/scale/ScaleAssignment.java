package br.com.escalalouvor.scale;

import br.com.escalalouvor.instrument.Instrument;
import br.com.escalalouvor.schedule.WorshipService;
import br.com.escalalouvor.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** Uma função (instrumento ou vocal) na escala de um culto. */
@Entity
@Table(name = "scale_assignments")
public class ScaleAssignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "service_id", nullable = false)
    private WorshipService service;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "instrument_id", nullable = false)
    private Instrument instrument;

    @Column(nullable = false)
    private int position;

    /** O músico recusou participar (foi escalado sem ter marcado disponibilidade). */
    @Column(nullable = false)
    private boolean declined;

    protected ScaleAssignment() {
    }

    public ScaleAssignment(WorshipService service, User user, Instrument instrument, int position) {
        this.service = service;
        this.user = user;
        this.instrument = instrument;
        this.position = position;
    }

    public Long getId() { return id; }
    public WorshipService getService() { return service; }
    public User getUser() { return user; }
    public Instrument getInstrument() { return instrument; }
    public int getPosition() { return position; }
    public boolean isVocal() { return instrument.isVocal(); }
    public boolean isDeclined() { return declined; }
    public void setDeclined(boolean declined) { this.declined = declined; }
}
