package br.com.escalalouvor.user;

import br.com.escalalouvor.band.Band;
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
import java.time.Instant;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false, length = 160)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    @Column(nullable = false)
    private boolean active = true;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "band_id")
    private Band band;

    /** Código secreto incluído no token; trocar invalida todos os logins abertos desta conta. */
    @Column(name = "security_stamp", nullable = false, length = 36)
    private String securityStamp = java.util.UUID.randomUUID().toString();

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected User() {
    }

    public User(String fullName, String email, String passwordHash, Role role) {
        this.fullName = fullName;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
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

    public Long getId() { return id; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    /** Trocar a senha desconecta os logins abertos com a senha antiga. */
    public void setPasswordHash(String passwordHash) {
        if (this.passwordHash != null) {
            rotateSecurityStamp();
        }
        this.passwordHash = passwordHash;
    }
    public Role getRole() { return role; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) {
        if (this.active && !active) {
            rotateSecurityStamp();
        }
        this.active = active;
    }

    public String getSecurityStamp() { return securityStamp; }

    public void rotateSecurityStamp() {
        securityStamp = java.util.UUID.randomUUID().toString();
    }
    public Instant getCreatedAt() { return createdAt; }
    public boolean isAdmin() { return role == Role.ADMIN; }
    public Band getBand() { return band; }
    public void setBand(Band band) { this.band = band; }
}
