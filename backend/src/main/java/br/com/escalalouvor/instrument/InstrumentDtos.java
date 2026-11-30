package br.com.escalalouvor.instrument;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class InstrumentDtos {

    private InstrumentDtos() {
    }

    public record InstrumentResponse(Long id, String name, int displayOrder, boolean active, boolean vocal) {
        public static InstrumentResponse of(Instrument instrument) {
            return new InstrumentResponse(instrument.getId(), instrument.getName(),
                    instrument.getDisplayOrder(), instrument.isActive(), instrument.isVocal());
        }
    }

    public record InstrumentRequest(
            @NotBlank(message = "Informe o nome do instrumento.") @Size(max = 60, message = "Nome muito longo.") String name,
            Integer displayOrder,
            Boolean active) {
    }

    public record InstrumentRef(Long id, String name, boolean vocal) {
        public static InstrumentRef of(Instrument instrument) {
            return new InstrumentRef(instrument.getId(), instrument.getName(), instrument.isVocal());
        }
    }
}
