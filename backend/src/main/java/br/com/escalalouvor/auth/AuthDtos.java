package br.com.escalalouvor.auth;

import br.com.escalalouvor.common.Passwords;
import br.com.escalalouvor.user.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record LoginRequest(
            @NotBlank(message = "Informe o e-mail.") @Email(message = "E-mail inválido.") String email,
            @NotBlank(message = "Informe a senha.") @Size(max = 128, message = "Senha inválida.") String password) {
    }

    public record RegisterRequest(
            @NotBlank(message = "Informe o nome completo.") @Size(max = 120, message = "Nome muito longo.") String fullName,
            @NotBlank(message = "Informe o e-mail.") @Email(message = "E-mail inválido.") @Size(max = 160) String email,
            @NotBlank(message = "Informe a senha.") @Size(min = Passwords.MIN_LENGTH, max = 72, message = "A senha deve ter entre 8 e 72 caracteres.") String password,
            List<Long> instrumentIds,
            String inviteCode) {
    }

    /** Troca da própria senha (líder ou músico). */
    public record PasswordChangeRequest(
            @NotBlank(message = "Informe a senha atual.") String currentPassword,
            @NotBlank(message = "Informe a nova senha.") @Size(min = Passwords.MIN_LENGTH, max = 72, message = "A senha deve ter entre 8 e 72 caracteres.") String newPassword) {
    }

    public record AuthUser(Long id, String fullName, String email, Role role) {
    }

    public record AuthResponse(String token, Instant expiresAt, AuthUser user) {
    }
}
