package br.com.escalalouvor.auth;

import br.com.escalalouvor.auth.AuthDtos.AuthResponse;
import br.com.escalalouvor.auth.AuthDtos.AuthUser;
import br.com.escalalouvor.auth.AuthDtos.LoginRequest;
import br.com.escalalouvor.auth.AuthDtos.PasswordChangeRequest;
import br.com.escalalouvor.auth.AuthDtos.RegisterRequest;
import br.com.escalalouvor.band.BandService;
import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.security.LoginThrottle;
import br.com.escalalouvor.security.SecurityEvents;
import br.com.escalalouvor.user.MusicianService;
import br.com.escalalouvor.user.MusicianService.MusicianData;
import br.com.escalalouvor.user.User;
import br.com.escalalouvor.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {


    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final MusicianService musicianService;
    private final BandService bandService;
    private final LoginThrottle loginThrottle;
    // Hash comparado quando o e-mail não existe: o tempo de resposta não revela contas.
    private final String dummyHash;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, TokenService tokenService,
            MusicianService musicianService, BandService bandService, LoginThrottle loginThrottle) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
        this.musicianService = musicianService;
        this.bandService = bandService;
        this.loginThrottle = loginThrottle;
        this.dummyHash = passwordEncoder.encode("conta-inexistente");
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim();
        loginThrottle.checkAllowed(email);
        if (br.com.escalalouvor.common.Passwords.tooLong(request.password())) {
            return failLogin(email);
        }
        User user = users.findByEmailIgnoreCase(email).orElse(null);
        String hash = user != null ? user.getPasswordHash() : dummyHash;
        boolean matches = passwordEncoder.matches(request.password(), hash);
        if (user == null || !matches) {
            return failLogin(email);
        }
        loginThrottle.recordSuccess(email);
        if (!user.isActive()) {
            SecurityEvents.warn("login_inactive", "userId={}", user.getId());
            throw new ApiException(HttpStatus.FORBIDDEN, "Sua conta está desativada. Procure o líder de louvor.");
        }
        SecurityEvents.info("login_ok", "userId={} role={}", user.getId(), user.getRole());
        return toResponse(user);
    }

    private AuthResponse failLogin(String email) {
        loginThrottle.recordFailure(email);
        SecurityEvents.warn("login_failed", "email={}", email);
        throw new ApiException(HttpStatus.UNAUTHORIZED, "E-mail ou senha incorretos.");
    }

    /**
     * Cadastro pelo link de convite da banda: sempre cria um MÚSICO, nunca um administrador,
     * e só é aceito com um convite ativo.
     */
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        bandService.resolveInvite(request.inviteCode());
        User user = musicianService.createMusician(new MusicianData(request.fullName(), request.email(),
                request.password(), request.instrumentIds(), null, true));
        SecurityEvents.info("register", "userId={}", user.getId());
        return toResponse(user);
    }

    /**
     * Troca a própria senha. Os logins abertos com a senha antiga caem; quem trocou recebe um
     * token novo e continua conectado.
     */
    @Transactional
    public AuthResponse changePassword(Long userId, PasswordChangeRequest request) {
        User user = users.findById(userId).orElseThrow(() -> ApiException.notFound("Usuário não encontrado."));
        if (br.com.escalalouvor.common.Passwords.tooLong(request.currentPassword())
                || !passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            SecurityEvents.warn("password_change_failed", "userId={}", userId);
            throw ApiException.badRequest("A senha atual está incorreta.");
        }
        br.com.escalalouvor.common.Passwords.validateNew(request.newPassword());
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        users.flush();
        SecurityEvents.info("password_changed", "userId={}", userId);
        return toResponse(user);
    }

    public static AuthUser toAuthUser(User user) {
        return new AuthUser(user.getId(), user.getFullName(), user.getEmail(), user.getRole());
    }

    private AuthResponse toResponse(User user) {
        TokenService.IssuedToken token = tokenService.issue(user);
        return new AuthResponse(token.value(), token.expiresAt(), toAuthUser(user));
    }
}
