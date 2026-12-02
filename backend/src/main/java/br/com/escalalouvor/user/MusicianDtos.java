package br.com.escalalouvor.user;

import br.com.escalalouvor.common.Passwords;
import br.com.escalalouvor.instrument.InstrumentDtos.InstrumentRef;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;

public final class MusicianDtos {

    private MusicianDtos() {
    }

    public record MusicianResponse(Long id, String fullName, String email, String phone, boolean active,
            List<InstrumentRef> instruments, Instant createdAt) {

        public static MusicianResponse of(MusicianProfile profile) {
            User user = profile.getUser();
            List<InstrumentRef> instruments = profile.getInstruments().stream()
                    .sorted(Comparator.comparingInt(i -> i.getDisplayOrder()))
                    .map(InstrumentRef::of)
                    .toList();
            return new MusicianResponse(user.getId(), user.getFullName(), user.getEmail(), profile.getPhone(),
                    user.isActive(), instruments, user.getCreatedAt());
        }
    }

    /**
     * Edição pelo administrador. O administrador não cria músicos nem define senhas: o músico
     * cria o próprio acesso pelo link de convite.
     */
    public record AdminMusicianRequest(
            @NotBlank(message = "Informe o nome completo.") @Size(max = 120, message = "Nome muito longo.") String fullName,
            @NotBlank(message = "Informe o e-mail.") @Email(message = "E-mail inválido.") @Size(max = 160) String email,
            @Size(max = 30, message = "Telefone muito longo.") String phone,
            List<Long> instrumentIds,
            Boolean active) {
    }

    public record ActiveRequest(@jakarta.validation.constraints.NotNull(message = "Informe se o cadastro fica ativo.") Boolean active) {
    }

    /** Edição do próprio cadastro pelo músico. */
    public record ProfileRequest(
            @NotBlank(message = "Informe o nome completo.") @Size(max = 120, message = "Nome muito longo.") String fullName,
            @NotBlank(message = "Informe o e-mail.") @Email(message = "E-mail inválido.") @Size(max = 160) String email,
            @Size(max = 30, message = "Telefone muito longo.") String phone,
            List<Long> instrumentIds) {
    }

    public record PasswordChangeRequest(
            @NotBlank(message = "Informe a senha atual.") String currentPassword,
            @NotBlank(message = "Informe a nova senha.") @Size(min = Passwords.MIN_LENGTH, max = 72, message = "A senha deve ter entre 8 e 72 caracteres.") String newPassword) {
    }
}
