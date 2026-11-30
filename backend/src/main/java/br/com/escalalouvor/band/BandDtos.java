package br.com.escalalouvor.band;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class BandDtos {

    private BandDtos() {
    }

    public record BandResponse(Long id, String name, String inviteCode, boolean inviteActive, long memberCount,
            Instant createdAt) {
    }

    /** Situação da banda para o administrador: exists=false enquanto ainda não foi criada. */
    public record AdminBandResponse(boolean exists, BandResponse band) {
    }

    /** Dados públicos usados para personalizar o painel e a tela de login. */
    public record PublicBand(String name) {
    }

    public record InvitePreview(String bandName) {
    }

    public record BandRequest(
            @NotBlank(message = "Informe o nome da banda.") @Size(max = 120, message = "Nome muito longo.") String name) {
    }

    public record InviteStatusRequest(@jakarta.validation.constraints.NotNull(message = "Informe se o convite fica ativo.") Boolean active) {
    }
}
