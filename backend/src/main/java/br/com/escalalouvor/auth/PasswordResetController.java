package br.com.escalalouvor.auth;

import br.com.escalalouvor.common.Passwords;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import org.springframework.http.HttpStatus;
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

    /** O código vai no corpo, nunca no caminho: assim não aparece em logs de acesso de proxies. */
    public record TokenRequest(@NotBlank(message = "Link inválido.") @Size(max = 100) String token) {
    }

    public record ResetRequest(
            @NotBlank(message = "Link inválido.") @Size(max = 100) String token,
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

    @PostMapping("/api/public/password-reset/preview")
    ResetPreview preview(@Valid @RequestBody TokenRequest request) {
        return new ResetPreview(service.preview(request.token()));
    }

    @PostMapping("/api/public/password-reset")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reset(@Valid @RequestBody ResetRequest request) {
        service.reset(request.token(), request.password());
    }
}
