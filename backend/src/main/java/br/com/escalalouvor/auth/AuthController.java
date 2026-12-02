package br.com.escalalouvor.auth;

import br.com.escalalouvor.auth.AuthDtos.AuthResponse;
import br.com.escalalouvor.auth.AuthDtos.AuthUser;
import br.com.escalalouvor.auth.AuthDtos.LoginRequest;
import br.com.escalalouvor.auth.AuthDtos.PasswordChangeRequest;
import br.com.escalalouvor.auth.AuthDtos.RegisterRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final CurrentUser currentUser;

    public AuthController(AuthService authService, CurrentUser currentUser) {
        this.authService = authService;
        this.currentUser = currentUser;
    }

    @PostMapping("/login")
    AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PutMapping("/password")
    AuthResponse changePassword(@Valid @RequestBody PasswordChangeRequest request) {
        return authService.changePassword(currentUser.require().getId(), request);
    }

    @GetMapping("/me")
    AuthUser me() {
        return AuthService.toAuthUser(currentUser.require());
    }
}
