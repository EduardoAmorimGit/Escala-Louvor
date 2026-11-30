package br.com.escalalouvor.common;

import java.net.URI;

public final class Links {

    private Links() {
    }

    /** Aceita apenas endereços http(s); vazio é permitido. */
    public static void validate(String link) {
        if (link == null || link.isBlank()) {
            return;
        }
        try {
            URI uri = URI.create(link.trim());
            String scheme = uri.getScheme();
            if (scheme == null || !(scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))
                    || uri.getHost() == null) {
                throw ApiException.badRequest("Link inválido. Use um endereço começando com http:// ou https://");
            }
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("Link inválido. Use um endereço começando com http:// ou https://");
        }
    }
}
