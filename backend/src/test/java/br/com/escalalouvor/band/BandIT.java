package br.com.escalalouvor.band;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.escalalouvor.IntegrationTest;
import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.user.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@AutoConfigureMockMvc
class BandIT extends IntegrationTest {

    @Autowired
    MockMvc mvc;

    @Test
    void soExisteUmaBandaPorIgreja() {
        band();
        assertThatThrownBy(() -> bandService.create("Outra", admin().getId()))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void cadastroSemConviteOuComConviteInvalidoERecusado() throws Exception {
        band();
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body(null)))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body("codigo-falso")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void conviteValidoColocaOMusicoNaBanda() throws Exception {
        band();
        bandService.setInviteActive(true);
        Band band = bandService.current().orElseThrow();
        mvc.perform(get("/api/public/invites/" + band.getInviteCode()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bandName").value(band.getName()));

        String email = unique("convidado");
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(body(band.getInviteCode()).replace("EMAIL", email)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("MUSICIAN"));

        User created = users.findByEmailIgnoreCase(email).orElseThrow();
        assertThat(bandService.current()).isPresent();
        assertThat(users.countByBandIdAndRole(band.getId(), created.getRole())).isPositive();
    }

    @Test
    void novoLinkInvalidaOAnteriorEConviteDesativadoERecusado() throws Exception {
        String old = band().getInviteCode();
        String fresh = bandService.regenerateInvite().inviteCode();
        assertThat(fresh).isNotEqualTo(old);
        mvc.perform(get("/api/public/invites/" + old)).andExpect(status().isBadRequest());

        bandService.setInviteActive(false);
        mvc.perform(get("/api/public/invites/" + fresh)).andExpect(status().isBadRequest());
        bandService.setInviteActive(true);
        mvc.perform(get("/api/public/invites/" + fresh)).andExpect(status().isOk());
    }

    private static String body(String code) {
        return """
                {"fullName":"Convidado","email":"EMAIL","password":"senha123"%s}
                """.formatted(code == null ? "" : ",\"inviteCode\":\"" + code + "\"").replace("EMAIL",
                code == null || code.equals("codigo-falso") ? unique("x") : "EMAIL");
    }
}
