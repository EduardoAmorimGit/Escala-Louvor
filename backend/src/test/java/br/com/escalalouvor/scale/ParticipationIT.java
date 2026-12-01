package br.com.escalalouvor.scale;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.escalalouvor.IntegrationTest;
import br.com.escalalouvor.auth.TokenService;
import br.com.escalalouvor.scale.ScaleDtos.AssignmentRequest;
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
class ParticipationIT extends IntegrationTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    TokenService tokenService;

    @Autowired
    ScheduleService scheduleService;

    @Autowired
    ScaleService scaleService;

    private String bearer(User u) {
        return "Bearer " + tokenService.issue(u).value();
    }

    private void answer(Long serviceId, User u, boolean participate, int expected) throws Exception {
        mvc.perform(post("/api/me/services/" + serviceId + "/participation").header("Authorization", bearer(u))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"participate\":" + participate + "}"))
                .andExpect(status().is(expected));
    }

    @Test
    void escaladoSemDisponibilidadeConfirmaOuRecusa() throws Exception {
        ServiceResponse service = scheduleService.generate(2034, 2).month().services().get(0);
        User disponivel = musician("Disponível Escalado", true, List.of());
        User confirma = musician("Vai Confirmar", true, List.of());
        User recusa = musician("Vai Recusar", true, List.of());
        available(service.id(), disponivel);
        scaleService.save(service.id(), List.of(new AssignmentRequest(disponivel.getId(), vocal()),
                new AssignmentRequest(confirma.getId(), vocal()), new AssignmentRequest(recusa.getId(), vocal())),
                ScaleStatus.PUBLISHED);

        // Pendentes: veem o culto com o aviso; os outros não os veem na equipe.
        mvc.perform(get("/api/me/services/" + service.id()).header("Authorization", bearer(confirma)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.myParticipation").value("PENDING"));
        mvc.perform(get("/api/me/services/" + service.id()).header("Authorization", bearer(disponivel)))
                .andExpect(jsonPath("$.team.length()").value(1));

        answer(service.id(), confirma, true, 200);
        answer(service.id(), recusa, false, 204);
        answer(service.id(), confirma, false, 400);

        mvc.perform(get("/api/me/services/" + service.id()).header("Authorization", bearer(disponivel)))
                .andExpect(jsonPath("$.team.length()").value(2));
        mvc.perform(get("/api/me/services/" + service.id()).header("Authorization", bearer(recusa)))
                .andExpect(status().isNotFound());

        // O líder vê a recusa, e ela se mantém ao salvar a escala de novo.
        assertThat(scaleService.save(service.id(), List.of(new AssignmentRequest(disponivel.getId(), vocal()),
                new AssignmentRequest(confirma.getId(), vocal()), new AssignmentRequest(recusa.getId(), vocal())),
                ScaleStatus.PUBLISHED).assignments())
                .extracting(ScaleDtos.AssignmentResponse::participation)
                .containsExactly(Participation.CONFIRMED, Participation.CONFIRMED, Participation.DECLINED);
    }

    @Test
    void quemMarcouDisponibilidadeNaoPrecisaConfirmar() throws Exception {
        ServiceResponse service = scheduleService.generate(2034, 3).month().services().get(0);
        User disponivel = musician("Já Disponível", true, List.of());
        available(service.id(), disponivel);
        scaleService.save(service.id(), List.of(new AssignmentRequest(disponivel.getId(), vocal())), ScaleStatus.PUBLISHED);
        mvc.perform(get("/api/me/services/" + service.id()).header("Authorization", bearer(disponivel)))
                .andExpect(jsonPath("$.myParticipation").value("CONFIRMED"));
        answer(service.id(), disponivel, true, 400);
    }
}
