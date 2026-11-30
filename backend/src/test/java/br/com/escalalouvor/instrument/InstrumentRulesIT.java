package br.com.escalalouvor.instrument;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.escalalouvor.IntegrationTest;
import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.instrument.InstrumentDtos.InstrumentRequest;
import br.com.escalalouvor.user.MusicianDtos.MusicianResponse;
import br.com.escalalouvor.user.MusicianDtos.ProfileRequest;
import br.com.escalalouvor.user.User;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class InstrumentRulesIT extends IntegrationTest {

    @Autowired
    InstrumentService instrumentService;

    @Test
    void musicoSalvaCadastroMesmoComInstrumentoDesativado() {
        InstrumentDtos.InstrumentResponse sax = instrumentService.create(new InstrumentRequest("Sax " + unique("i"), 50, true));
        User musico = musician("Saxofonista", false, List.of(sax.id()));
        instrumentService.update(sax.id(), new InstrumentRequest(sax.name(), 50, false));

        MusicianResponse saved = musicianService.updateOwnProfile(musico.getId(),
                new ProfileRequest("Saxofonista", musico.getEmail(), null, List.of(sax.id())));
        assertThat(saved.instruments()).extracting(i -> i.id()).containsExactly(sax.id());

        // Um músico que não tinha o instrumento continua sem poder escolhê-lo.
        User outro = musician("Outro", false, List.of());
        assertThatThrownBy(() -> musicianService.updateOwnProfile(outro.getId(),
                new ProfileRequest("Outro", outro.getEmail(), null, List.of(sax.id()))))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void vocalNaoPodeSerDesativado() {
        assertThatThrownBy(() -> instrumentService.update(vocal(), new InstrumentRequest("Vocal", 0, false)))
                .isInstanceOf(ApiException.class);
    }
}
