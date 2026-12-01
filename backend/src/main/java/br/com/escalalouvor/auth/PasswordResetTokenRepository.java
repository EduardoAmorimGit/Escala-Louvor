package br.com.escalalouvor.auth;

import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {

    @Query("select t from PasswordResetToken t join fetch t.user where t.tokenHash = ?1")
    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    /** Invalida os links ainda não usados de um usuário. */
    @Modifying(flushAutomatically = true)
    @Query("update PasswordResetToken t set t.usedAt = ?2 where t.user.id = ?1 and t.usedAt is null")
    int voidOpenTokens(Long userId, Instant now);
}
