package br.com.escalalouvor.scale;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.escalalouvor.IntegrationTest;
import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.instrument.InstrumentRepository;
import br.com.escalalouvor.scale.ScaleDtos.AssignmentRequest;
import br.com.escalalouvor.scale.ScaleDtos.ScaleResponse;
import br.com.escalalouvor.schedule.ScaleStatus;
import br.com.escalalouvor.schedule.ScheduleDtos.ServiceResponse;
import br.com.escalalouvor.schedule.ScheduleService;
import br.com.escalalouvor.user.User;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class ScaleServiceIT extends IntegrationTest {

    @Autowired
    ScaleService scaleService;

    @Autowired
    ScheduleService scheduleService;

    @Autowired
    InstrumentRepository instruments;

    @Test
    void mesmoMusicoNaoPodeRepetirAMesmaFuncaoMasPodeTerFuncoesDiferentes() {
        ServiceResponse service = scheduleService.generate(2032, 1).month().services().get(0);
        Long teclado = instruments.findAll().stream().filter(i -> i.getName().equals("Teclado")).findFirst()
                .orElseThrow().getId();
        User ana = musician("Ana Teste", true, List.of(teclado));

        assertThatThrownBy(() -> scaleService.save(service.id(), List.of(new AssignmentRequest(ana.getId(), teclado),
                new AssignmentRequest(ana.getId(), teclado)), ScaleStatus.DRAFT))
                .isInstanceOf(ApiException.class);

        ScaleResponse saved = scaleService.save(service.id(), List.of(new AssignmentRequest(ana.getId(), vocal()),
                new AssignmentRequest(ana.getId(), teclado)), ScaleStatus.PUBLISHED);

        assertThat(saved.assignments()).extracting(ScaleDtos.AssignmentResponse::functionName)
                .containsExactly("Vocal", "Teclado");
        assertThat(saved.service().scaleStatus()).isEqualTo(ScaleStatus.PUBLISHED);
    }

    @Test
    void musicoNaoPodeTocarDoisInstrumentosNoMesmoCulto() {
        ServiceResponse service = scheduleService.generate(2032, 3).month().services().get(0);
        Long violao = instrumentId("Violão");
        Long baixo = instrumentId("Baixo");
        User joao = musician("João Teste", true, List.of(violao, baixo));

        assertThatThrownBy(() -> scaleService.save(service.id(), List.of(new AssignmentRequest(joao.getId(), violao),
                new AssignmentRequest(joao.getId(), baixo)), ScaleStatus.DRAFT))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("outro instrumento");

        // Instrumento + vocal continua permitido.
        ScaleResponse saved = scaleService.save(service.id(), List.of(new AssignmentRequest(joao.getId(), violao),
                new AssignmentRequest(joao.getId(), vocal())), ScaleStatus.DRAFT);
        assertThat(saved.assignments()).hasSize(2);
    }

    private Long instrumentId(String name) {
        return instruments.findAll().stream().filter(i -> i.getName().equals(name)).findFirst().orElseThrow().getId();
    }

    @Test
    void naoPublicaEscalaVazia() {
        ServiceResponse service = scheduleService.generate(2032, 2).month().services().get(0);
        assertThatThrownBy(() -> scaleService.save(service.id(), List.of(), ScaleStatus.PUBLISHED))
                .isInstanceOf(ApiException.class);
    }
}
