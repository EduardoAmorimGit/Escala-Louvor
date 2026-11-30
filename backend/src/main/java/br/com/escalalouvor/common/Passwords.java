package br.com.escalalouvor.common;

import java.nio.charset.StandardCharsets;

public final class Passwords {

    /** Limite do BCrypt: senhas acima de 72 bytes não podem ser usadas. */
    public static final int MAX_BYTES = 72;

    private Passwords() {
    }

    public static boolean tooLong(String password) {
        return password != null && password.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES;
    }

    public static void validateNew(String password) {
        if (password == null || password.length() < 6) {
            throw ApiException.badRequest("A senha deve ter pelo menos 6 caracteres.");
        }
        if (tooLong(password)) {
            throw ApiException.badRequest("A senha é longa demais. Use até 72 caracteres sem acentos.");
        }
    }
}
