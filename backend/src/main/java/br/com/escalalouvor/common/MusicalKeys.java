package br.com.escalalouvor.common;

import java.util.regex.Pattern;

/** Tons musicais válidos: as 12 notas (com grafias equivalentes) maiores ou menores, ex.: C, F#, Bbm. */
public final class MusicalKeys {

    private static final Pattern VALID = Pattern.compile("^(C|C#|Db|D|D#|Eb|E|F|F#|Gb|G|G#|Ab|A|A#|Bb|B)m?$");

    private MusicalKeys() {
    }

    /** Devolve o tom sem espaços, ou nulo se vazio; tom inexistente gera erro 400. */
    public static String clean(String key) {
        if (key == null || key.isBlank()) {
            return null;
        }
        String trimmed = key.trim();
        if (!VALID.matcher(trimmed).matches()) {
            throw ApiException.badRequest("Tom inválido: “" + trimmed + "”. Use uma nota de C a B, maior ou menor (ex.: G, F#, Bbm).");
        }
        return trimmed;
    }
}
