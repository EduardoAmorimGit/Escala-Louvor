package br.com.escalalouvor.config;

import br.com.escalalouvor.common.ApiError;
import br.com.escalalouvor.user.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

/**
 * Um token ainda válido não basta: a conta precisa existir e estar ativa. Desativar um músico
 * (ou administrador) encerra o acesso imediatamente, com 401 para o front-end deslogar.
 */
public class ActiveUserFilter extends OncePerRequestFilter {

    private final UserRepository users;
    private final ObjectMapper objectMapper;

    public ActiveUserFilter(UserRepository users, ObjectMapper objectMapper) {
        this.users = users;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof Jwt jwt) {
            boolean active;
            try {
                active = users.findById(Long.valueOf(jwt.getSubject())).map(u -> u.isActive()).orElse(false);
            } catch (NumberFormatException ex) {
                active = false;
            }
            if (!active) {
                SecurityContextHolder.clearContext();
                response.setStatus(HttpStatus.UNAUTHORIZED.value());
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.setCharacterEncoding("UTF-8");
                response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Bearer");
                objectMapper.writeValue(response.getOutputStream(), ApiError.of(HttpStatus.UNAUTHORIZED,
                        "Sua conta está desativada. Procure o líder de louvor."));
                return;
            }
        }
        chain.doFilter(request, response);
    }
}
