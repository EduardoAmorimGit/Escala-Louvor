package br.com.escalalouvor.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class MusicalKeysTest {

    @Test
    void aceitaAsDozeNotasMaioresEMenores() {
        for (String note : new String[] {"C", "C#", "Db", "D", "D#", "Eb", "E", "F", "F#", "Gb", "G", "G#", "Ab", "A", "A#", "Bb", "B"}) {
            assertThat(MusicalKeys.clean(note)).isEqualTo(note);
            assertThat(MusicalKeys.clean(" " + note + "m ")).isEqualTo(note + "m");
        }
        assertThat(MusicalKeys.clean("")).isNull();
        assertThat(MusicalKeys.clean(null)).isNull();
    }

    @Test
    void recusaTonsQueNaoExistem() {
        for (String bad : new String[] {"J", "H", "c", "Cb#", "E#", "Fb", "Am7", "Dó", "G maior", "mm", "m"}) {
            assertThatThrownBy(() -> MusicalKeys.clean(bad)).as(bad).isInstanceOf(ApiException.class);
        }
    }
}
