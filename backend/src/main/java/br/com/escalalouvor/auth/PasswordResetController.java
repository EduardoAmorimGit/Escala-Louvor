package br.com.escalalouvor.auth;

import br.com.escalalouvor.common.Passwords;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PasswordResetController {

    public record ResetLinkResponse(String token, Instant expiresAt) {
    }

    public record ResetPreview(String firstName) {
    }

    public record ResetRequest(
            @NotBlank(message = "Informe a nova senha.") @Size(min = Passwords.MIN_LENGTH, max = 72, message = "A senha deve ter entre 8 e 72 caracteres.") String password) {
    }

    private final PasswordResetService service;
    private final CurrentUser currentUser;

    public PasswordResetController(PasswordResetService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    /** O líder gera o link de nova senha de um músico. */
    @PostMapping("/api/admin/musicians/{id}/password-reset")
    ResetLinkResponse issue(@PathVariable Long id) {
        PasswordResetService.IssuedLink link = service.issue(id, currentUser.require().getId());
        return new ResetLinkResponse(link.token(), link.expiresAt());
    }

    @GetMapping("/api/public/password-reset/{token}")
    ResetPreview preview(@PathVariable String token) {
        return new ResetPreview(service.preview(token));
    }

    @PostMapping("/api/public/password-reset/{token}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reset(@PathVariable String token, @Valid @RequestBody ResetRequest request) {
        service.reset(token, request.password());
    }
}
