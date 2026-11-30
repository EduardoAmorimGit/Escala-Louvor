package br.com.escalalouvor.auth;

import br.com.escalalouvor.auth.AuthDtos.AuthResponse;
import br.com.escalalouvor.auth.AuthDtos.AuthUser;
import br.com.escalalouvor.auth.AuthDtos.LoginRequest;
import br.com.escalalouvor.auth.AuthDtos.RegisterRequest;
import br.com.escalalouvor.common.ApiException;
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
    // Hash comparado quando o e-mail não existe: o tempo de resposta não revela contas.
    private final String dummyHash;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, TokenService tokenService,
            MusicianService musicianService) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
        this.musicianService = musicianService;
        this.dummyHash = passwordEncoder.encode("conta-inexistente");
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = users.findByEmailIgnoreCase(request.email().trim()).orElse(null);
        String hash = user != null ? user.getPasswordHash() : dummyHash;
        boolean matches = passwordEncoder.matches(request.password(), hash);
        if (user == null || !matches) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "E-mail ou senha incorretos.");
        }
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Sua conta está desativada. Procure o administrador.");
        }
        return toResponse(user);
    }

    /** Cadastro público: sempre cria um MÚSICO, nunca um administrador. */
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        User user = musicianService.createMusician(new MusicianData(request.fullName(), request.email(),
                request.password(), request.instrumentIds(), request.singsVocal(), null, true));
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
