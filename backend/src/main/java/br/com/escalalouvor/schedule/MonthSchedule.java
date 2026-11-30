package br.com.escalalouvor.schedule;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.YearMonth;

/** Programação de um mês: agrupa os cultos e controla o período de disponibilidade. */
@Entity
@Table(name = "month_schedules")
public class MonthSchedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private int year;

    @Column(nullable = false)
    private int month;

    @Column(name = "availability_open", nullable = false)
    private boolean availabilityOpen;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected MonthSchedule() {
    }

    public MonthSchedule(YearMonth yearMonth) {
        this.year = yearMonth.getYear();
        this.month = yearMonth.getMonthValue();
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public int getYear() { return year; }
    public int getMonth() { return month; }
    public YearMonth getYearMonth() { return YearMonth.of(year, month); }
    public boolean isAvailabilityOpen() { return availabilityOpen; }
    public void setAvailabilityOpen(boolean availabilityOpen) { this.availabilityOpen = availabilityOpen; }
}
