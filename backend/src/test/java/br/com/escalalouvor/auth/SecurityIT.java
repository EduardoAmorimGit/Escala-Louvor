package br.com.escalalouvor.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.escalalouvor.IntegrationTest;
import br.com.escalalouvor.scale.ScaleDtos.AssignmentRequest;
import br.com.escalalouvor.scale.ScaleService;
import br.com.escalalouvor.schedule.ScaleStatus;
import br.com.escalalouvor.schedule.ScheduleDtos.ServiceResponse;
import br.com.escalalouvor.schedule.ScheduleService;
import br.com.escalalouvor.user.User;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@AutoConfigureMockMvc
class SecurityIT extends IntegrationTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    TokenService tokenService;

    @Autowired
    ScheduleService scheduleService;

    @Autowired
    ScaleService scaleService;

    @Test
    void cadastroPorConviteSempreCriaMusicoMesmoPedindoAdmin() throws Exception {
        String code = band().getInviteCode();
        bandService.setInviteActive(true);
        String body = """
                {"fullName":"Novo","email":"%s","password":"senha123","role":"ADMIN","inviteCode":"%s"}
                """.formatted(unique("novo"), code);
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("MUSICIAN"));
    }

    @Test
    void cadastroRecusaSenhaComMenosDeOitoCaracteres() throws Exception {
        String code = band().getInviteCode();
        bandService.setInviteActive(true);
        String body = """
                {"fullName":"Curta","email":"%s","password":"1234567","inviteCode":"%s"}
                """.formatted(unique("curta"), code);
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void musicoNaoAcessaRotasAdministrativas() throws Exception {
        User musician = musician("Sem Acesso", false, List.of());
        mvc.perform(get("/api/admin/musicians").header("Authorization", bearer(musician)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/musicians")).andExpect(status().isUnauthorized());
    }

    @Test
    void administradorNaoCriaMusicosApenasPeloConvite() throws Exception {
        String body = """
                {"fullName":"Criado pelo admin","email":"%s","password":"senha123"}
                """.formatted(unique("admin-cria"));
        mvc.perform(post("/api/admin/musicians").header("Authorization", bearer(admin()))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(result -> org.assertj.core.api.Assertions.assertThat(result.getResponse().getStatus())
                        .isIn(404, 405));
    }

    @Test
    void administradorAcessaPainel() throws Exception {
        mvc.perform(get("/api/admin/dashboard").header("Authorization", bearer(admin())))
                .andExpect(status().isOk());
    }

    @Test
    void repertorioSoParaMusicoEscaladoEmEscalaPublicada() throws Exception {
        ServiceResponse service = scheduleService.generate(2033, 3).month().services().get(0);
        User escalado = musician("Escalado", true, List.of());
        User outro = musician("Outro", true, List.of());

        scaleService.save(service.id(), List.of(new AssignmentRequest(escalado.getId(), vocal())), ScaleStatus.DRAFT);
        // Rascunho ainda não é visível nem para quem está escalado.
        mvc.perform(get("/api/me/services/" + service.id()).header("Authorization", bearer(escalado)))
                .andExpect(status().isNotFound());

        scaleService.setStatus(service.id(), ScaleStatus.PUBLISHED);
        mvc.perform(get("/api/me/services/" + service.id()).header("Authorization", bearer(escalado)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.myFunctions[0]").value("Vocal"));
        mvc.perform(get("/api/me/services/" + service.id()).header("Authorization", bearer(outro)))
                .andExpect(status().isNotFound());
    }

    @Test
    void loginRecusaSenhaErradaEContaDesativada() throws Exception {
        User musician = musician("Login Teste", false, List.of());
        String wrong = """
                {"email":"%s","password":"errada"}""".formatted(musician.getEmail());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(wrong))
                .andExpect(status().isUnauthorized());

        musicianService.setActive(musician.getId(), false);
        String right = """
                {"email":"%s","password":"senha123"}""".formatted(musician.getEmail());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(right))
                .andExpect(status().isForbidden());
    }

    @Test
    void tokenDeContaDesativadaPerdeAcessoNaHora() throws Exception {
        User musician = musician("Desativado Depois", false, List.of());
        String token = bearer(musician);
        mvc.perform(get("/api/me/profile").header("Authorization", token)).andExpect(status().isOk());

        musicianService.setActive(musician.getId(), false);
        mvc.perform(get("/api/me/profile").header("Authorization", token)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").header("Authorization", token)).andExpect(status().isUnauthorized());
    }

    @Test
    void tokenDeOutraContaComMesmoIdERecusado() throws Exception {
        // Simula o banco zerado: o id passa a ser de outra pessoa, com outro código secreto.
        User musician = musician("Id Reaproveitado", false, List.of());
        String oldToken = bearer(musician);
        User current = users.findById(musician.getId()).orElseThrow();
        current.rotateSecurityStamp();
        users.saveAndFlush(current);
        mvc.perform(get("/api/me/profile").header("Authorization", oldToken)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/me/profile").header("Authorization", bearer(current))).andExpect(status().isOk());
    }

    @Test
    void trocarSenhaDesconectaLoginAntigo() throws Exception {
        User musician = musician("Troca Senha", false, List.of());
        String oldToken = bearer(musician);
        musicianService.changeOwnPassword(musician.getId(),
                new br.com.escalalouvor.user.MusicianDtos.PasswordChangeRequest("senha123", "senhaNova9"));
        mvc.perform(get("/api/me/profile").header("Authorization", oldToken)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"senhaNova9\"}".formatted(musician.getEmail())))
                .andExpect(status().isOk());
    }

    @Test
    void corpoVazioNaoDesativaMusico() throws Exception {
        User musician = musician("Corpo Vazio", false, List.of());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch("/api/admin/musicians/" + musician.getId() + "/active")
                        .header("Authorization", bearer(admin())).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        org.assertj.core.api.Assertions.assertThat(users.findById(musician.getId()).orElseThrow().isActive()).isTrue();
    }

    private String bearer(User user) {
        return "Bearer " + tokenService.issue(user).value();
    }
}
