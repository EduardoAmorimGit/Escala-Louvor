package br.com.escalalouvor.repertoire;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public final class RepertoireDtos {

    private RepertoireDtos() {
    }

    /** Cantor de uma música e o tom em que ele canta. */
    public record VocalistRef(Long id, String fullName, String key) {
    }

    /**
     * key: tom da música no culto. Com um cantor (ou todos no mesmo tom), é o tom dele; com cantores
     * em tons diferentes, é nulo (veja cada cantor); sem cantor, o tom geral ou o original.
     */
    public record RepertoireItem(Long id, int position, Long songId, String title, String artist, String originalKey,
            String key, String link, String notes, List<VocalistRef> vocalists) {
    }

    public record VocalistRequest(
            @NotNull(message = "Selecione o cantor.") Long userId,
            @Size(max = 10, message = "Tom muito longo.") String key) {
    }

    public record RepertoireItemRequest(
            @NotNull(message = "Selecione a música.") Long songId,
            @Size(max = 10, message = "Tom muito longo.") String key,
            @Size(max = 500, message = "Link muito longo.") String link,
            @Size(max = 500, message = "Observações muito longas.") String notes,
            @Size(max = 10, message = "Cantores demais nesta música.")
            List<@NotNull(message = "Cantor inválido.") @Valid VocalistRequest> vocalists) {
    }

    public record SaveRepertoireRequest(
            @NotNull(message = "Informe as músicas do repertório.")
            @Size(max = 40, message = "Repertório com músicas demais.")
            List<@NotNull(message = "Música inválida.") @Valid RepertoireItemRequest> items) {
    }

    /** O cantor altera o próprio tom em uma música do culto. */
    public record MyKeyRequest(
            @NotBlank(message = "Informe o tom.") @Size(max = 10, message = "Tom muito longo.") String key) {
    }

    /** Último tom memorizado de um cantor em uma música. */
    public record SingerKey(Long songId, Long userId, String key) {
    }
}
