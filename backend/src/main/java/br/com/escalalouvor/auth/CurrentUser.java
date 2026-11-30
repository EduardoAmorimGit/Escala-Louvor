package br.com.escalalouvor.auth;

import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.user.User;
import br.com.escalalouvor.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

/** Resolve o usuário autenticado a partir do token e recusa contas desativadas. */
@Component
public class CurrentUser {

    private final UserRepository users;

    public CurrentUser(UserRepository users) {
        this.users = users;
    }

    public Long id() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof Jwt jwt)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Faça login para continuar.");
        }
        return Long.valueOf(jwt.getSubject());
    }

    public User require() {
        User user = users.findById(id())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Usuário não encontrado."));
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Sua conta está desativada. Procure o líder de louvor.");
        }
        return user;
    }
}
