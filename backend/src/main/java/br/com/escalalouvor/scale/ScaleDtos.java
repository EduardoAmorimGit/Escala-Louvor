package br.com.escalalouvor.scale;

import br.com.escalalouvor.availability.AvailabilityDtos.MusicianAvailability;
import br.com.escalalouvor.availability.AvailabilityStatus;
import br.com.escalalouvor.schedule.ScaleStatus;
import br.com.escalalouvor.schedule.ScheduleDtos.ServiceResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public final class ScaleDtos {

    private ScaleDtos() {
    }

    public record AssignmentResponse(Long id, Long userId, String fullName, Long instrumentId, String functionName,
            boolean vocal, boolean userActive, AvailabilityStatus availability, Participation participation) {
    }

    public record ScaleResponse(ServiceResponse service, List<AssignmentResponse> assignments,
            List<MusicianAvailability> candidates) {
    }

    public record AssignmentRequest(@NotNull(message = "Selecione o músico.") Long userId,
            @NotNull(message = "Selecione a função.") Long instrumentId) {
    }

    public record SaveScaleRequest(
            @NotNull(message = "Informe a lista de integrantes.")
            @jakarta.validation.constraints.Size(max = 60, message = "Escala com integrantes demais.")
            List<@NotNull(message = "Integrante inválido.") @Valid AssignmentRequest> assignments,
            @NotNull(message = "Informe o status da escala.") ScaleStatus status) {
    }

    public record StatusRequest(@NotNull ScaleStatus status) {
    }
}
