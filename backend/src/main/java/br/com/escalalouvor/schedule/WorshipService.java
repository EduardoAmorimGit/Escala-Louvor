package br.com.escalalouvor.schedule;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

/** Um culto (tabela {@code services}). Desativar não apaga o registro nem os dados ligados. */
@Entity
@Table(name = "services")
public class WorshipService {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "month_schedule_id", nullable = false)
    private MonthSchedule monthSchedule;

    @Column(name = "service_date", nullable = false)
    private LocalDate serviceDate;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Enumerated(EnumType.STRING)
    @Column(name = "day_of_week", nullable = false, length = 10)
    private DayOfWeek dayOfWeek;

    @Column(nullable = false, length = 120)
    private String description;

    @Column(length = 500)
    private String notes;

    @Column(nullable = false)
    private boolean active = true;

    @Enumerated(EnumType.STRING)
    @Column(name = "scale_status", nullable = false, length = 20)
    private ScaleStatus scaleStatus = ScaleStatus.DRAFT;

    @Column(name = "published_at")
    private Instant publishedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected WorshipService() {
    }

    public WorshipService(MonthSchedule monthSchedule, LocalDate serviceDate, LocalTime startTime, String description) {
        this.monthSchedule = monthSchedule;
        this.serviceDate = serviceDate;
        this.startTime = startTime;
        this.dayOfWeek = serviceDate.getDayOfWeek();
        this.description = description;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public void publish() {
        scaleStatus = ScaleStatus.PUBLISHED;
        publishedAt = Instant.now();
    }

    public void unpublish() {
        scaleStatus = ScaleStatus.DRAFT;
    }

    public boolean isPublished() {
        return scaleStatus == ScaleStatus.PUBLISHED;
    }

    public Long getId() { return id; }
    public MonthSchedule getMonthSchedule() { return monthSchedule; }
    public LocalDate getServiceDate() { return serviceDate; }
    public LocalTime getStartTime() { return startTime; }
    public DayOfWeek getDayOfWeek() { return dayOfWeek; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public ScaleStatus getScaleStatus() { return scaleStatus; }
    public Instant getPublishedAt() { return publishedAt; }
}
