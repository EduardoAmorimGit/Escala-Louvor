package br.com.escalalouvor.auth;

import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.common.Passwords;
import br.com.escalalouvor.security.SecurityEvents;
import br.com.escalalouvor.user.Role;
import br.com.escalalouvor.user.User;
import br.com.escalalouvor.user.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Nova senha por link: o líder gera o link para um músico e o envia (ex.: WhatsApp). O link é de
 * uso único, expira e só o hash SHA-256 do código fica no banco.
 */
@Service
public class PasswordResetService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String INVALID = "Este link de nova senha é inválido, já foi usado ou expirou. Peça um novo ao líder de louvor.";

    public record IssuedLink(String token, Instant expiresAt) {
    }

    private final PasswordResetTokenRepository tokens;
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;
    private final Duration ttl;

    public PasswordResetService(PasswordResetTokenRepository tokens, UserRepository users,
            PasswordEncoder passwordEncoder, Clock clock, @Value("${app.password-reset.ttl:24h}") Duration ttl) {
        this.tokens = tokens;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
        this.ttl = ttl;
    }

    /** Gera um link novo para o músico; links anteriores ainda não usados deixam de valer. */
    @Transactional
    public IssuedLink issue(Long musicianId, Long leaderId) {
        User user = users.findById(musicianId)
                .filter(u -> u.getRole() == Role.MUSICIAN)
                .orElseThrow(() -> ApiException.notFound("Músico não encontrado."));
        if (!user.isActive()) {
            throw ApiException.badRequest("Reative o cadastro do músico antes de gerar um link de nova senha.");
        }
        Instant now = clock.instant();
        tokens.voidOpenTokens(user.getId(), now);
        byte[] raw = new byte[32];
        RANDOM.nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        Instant expiresAt = now.plus(ttl);
        tokens.save(new PasswordResetToken(user, hash(token), expiresAt, users.getReferenceById(leaderId)));
        SecurityEvents.info("reset_link_issued", "userId={} by={}", user.getId(), leaderId);
        return new IssuedLink(token, expiresAt);
    }

    /** Primeiro nome do músico do link, se o link ainda vale. */
    @Transactional(readOnly = true)
    public String preview(String token) {
        return usable(token).getUser().getFullName().split(" ")[0];
    }

    @Transactional
    public void reset(String token, String newPassword) {
        PasswordResetToken link = usable(token);
        Passwords.validateNew(newPassword);
        User user = link.getUser();
        if (!user.isActive()) {
            throw ApiException.badRequest(INVALID);
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        Instant now = clock.instant();
        link.markUsed(now);
        tokens.voidOpenTokens(user.getId(), now);
        SecurityEvents.info("reset_used", "userId={}", user.getId());
    }

    private PasswordResetToken usable(String token) {
        if (token == null || token.isBlank() || token.length() > 100) {
            throw ApiException.badRequest(INVALID);
        }
        return tokens.findByTokenHash(hash(token))
                .filter(t -> t.isUsable(clock.instant()))
                .orElseThrow(() -> {
                    SecurityEvents.warn("reset_invalid", "");
                    return ApiException.badRequest(INVALID);
                });
    }

    static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
