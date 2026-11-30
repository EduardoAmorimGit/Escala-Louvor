package br.com.escalalouvor.schedule;

import java.time.DayOfWeek;
import java.time.format.TextStyle;
import java.util.Locale;

public final class DayLabels {

    private static final Locale PT_BR = Locale.forLanguageTag("pt-BR");

    private DayLabels() {
    }

    /** Ex.: "Sábado", "Domingo", "Terça-feira". */
    public static String of(DayOfWeek day) {
        String label = day.getDisplayName(TextStyle.FULL, PT_BR);
        return Character.toUpperCase(label.charAt(0)) + label.substring(1);
    }
}
