package br.com.escalalouvor.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.escalalouvor.IntegrationTest;
import br.com.escalalouvor.user.User;
import com.jayway.jsonpath.JsonPath;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@AutoConfigureMockMvc
class PasswordResetIT extends IntegrationTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    TokenService tokenService;

    private String bearer(User user) {
        return "Bearer " + tokenService.issue(user).value();
    }

    private String issue(User leader, User musician) throws Exception {
        String body = mvc.perform(post("/api/admin/musicians/" + musician.getId() + "/password-reset")
                        .header("Authorization", bearer(leader)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }

    private void login(User musician, String password, int expected) throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(musician.getEmail(), password)))
                .andExpect(status().is(expected));
    }

    @Test
    void liderGeraLinkEMusicoCriaNovaSenhaUmaVezSo() throws Exception {
        User leader = admin();
        User musician = musician("Esqueceu Senha", false, List.of());
        String token = issue(leader, musician);

        mvc.perform(get("/api/public/password-reset/" + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Esqueceu"));
        mvc.perform(post("/api/public/password-reset/" + token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"novaSenha9\"}"))
                .andExpect(status().isNoContent());

        login(musician, "novaSenha9", 200);
        login(musician, "senha123", 401);
        // Link de uso único.
        mvc.perform(post("/api/public/password-reset/" + token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"outraSenha9\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void novoLinkCancelaOAnteriorELinkInvalidoERecusado() throws Exception {
        User leader = admin();
        User musician = musician("Dois Links", false, List.of());
        String first = issue(leader, musician);
        String second = issue(leader, musician);
        mvc.perform(get("/api/public/password-reset/" + first)).andExpect(status().isBadRequest());
        mvc.perform(get("/api/public/password-reset/" + second)).andExpect(status().isOk());
        mvc.perform(get("/api/public/password-reset/codigo-inventado")).andExpect(status().isBadRequest());
        mvc.perform(post("/api/public/password-reset/" + second).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"123\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void soOLiderGeraLinkEMusicoDesativadoNaoRecebe() throws Exception {
        User musician = musician("Sem Permissao", false, List.of());
        User other = musician("Outro Musico", false, List.of());
        mvc.perform(post("/api/admin/musicians/" + other.getId() + "/password-reset").header("Authorization", bearer(musician)))
                .andExpect(status().isForbidden());

        musicianService.setActive(other.getId(), false);
        mvc.perform(post("/api/admin/musicians/" + other.getId() + "/password-reset").header("Authorization", bearer(admin())))
                .andExpect(status().isBadRequest());
    }
}
