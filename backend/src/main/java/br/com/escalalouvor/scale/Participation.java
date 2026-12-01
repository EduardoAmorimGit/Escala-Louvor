package br.com.escalalouvor.scale;

/** Situação de um músico escalado em um culto. */
public enum Participation {
    /** Marcou disponibilidade ou confirmou: aparece na escala. */
    CONFIRMED,
    /** Escalado sem ter marcado disponibilidade: precisa confirmar. */
    PENDING,
    /** Recusou: fica fora da escala. */
    DECLINED
}
