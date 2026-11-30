package br.com.escalalouvor.repertoire;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public final class RepertoireDtos {

    private RepertoireDtos() {
    }

    public record PersonRef(Long id, String fullName) {
    }

    public record RepertoireItem(Long id, int position, Long songId, String title, String artist, String originalKey,
            String key, String link, String notes, List<PersonRef> vocalists) {
    }

    public record RepertoireItemRequest(
            @NotNull(message = "Selecione a música.") Long songId,
            @Size(max = 10, message = "Tom muito longo.") String key,
            @Size(max = 500, message = "Link muito longo.") String link,
            @Size(max = 500, message = "Observações muito longas.") String notes,
            List<Long> vocalistIds) {
    }

    public record SaveRepertoireRequest(
            @NotNull(message = "Informe as músicas do repertório.")
            @Size(max = 40, message = "Repertório com músicas demais.")
            List<@NotNull(message = "Música inválida.") @Valid RepertoireItemRequest> items) {
    }
}
