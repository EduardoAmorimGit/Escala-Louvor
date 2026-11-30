package br.com.escalalouvor.schedule;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.escalalouvor.IntegrationTest;
import br.com.escalalouvor.availability.AvailabilityDtos.MyMonthAvailability;
import br.com.escalalouvor.availability.AvailabilityService;
import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.schedule.ScheduleDtos.GenerateResponse;
import br.com.escalalouvor.schedule.ScheduleDtos.ServiceResponse;
import br.com.escalalouvor.schedule.ScheduleDtos.ServiceUpdateRequest;
import br.com.escalalouvor.user.User;
import java.time.LocalTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class ScheduleServiceIT extends IntegrationTest {

    @Autowired
    ScheduleService scheduleService;

    @Autowired
    AvailabilityService availabilityService;

    @Test
    void gerarDuasVezesOMesmoMesNaoDuplicaCultos() {
        GenerateResponse first = scheduleService.generate(2031, 3);
        GenerateResponse second = scheduleService.generate(2031, 3);

        assertThat(first.created()).isEqualTo(first.month().services().size()).isPositive();
        assertThat(second.created()).isZero();
        assertThat(second.skipped()).isEqualTo(first.created());
        assertThat(second.month().services()).hasSize(first.created());
    }

    @Test
    void desativarCultoDeDomingoDeManhaNaoAfetaOCultoDaNoite() {
        List<ServiceResponse> services = scheduleService.generate(2031, 4).month().services();
        ServiceResponse morning = services.stream()
                .filter(s -> s.dayOfWeek().equals("SUNDAY") && s.time().equals(LocalTime.of(10, 0)))
                .findFirst().orElseThrow();
        ServiceResponse evening = services.stream()
                .filter(s -> s.date().equals(morning.date()) && s.time().equals(LocalTime.of(18, 0)))
                .findFirst().orElseThrow();

        scheduleService.update(morning.id(), new ServiceUpdateRequest(null, null, false));

        assertThat(scheduleService.getResponse(morning.id()).active()).isFalse();
        assertThat(scheduleService.getResponse(evening.id()).active()).isTrue();

        // Reativar preserva o registro.
        scheduleService.update(morning.id(), new ServiceUpdateRequest(null, null, true));
        assertThat(scheduleService.getResponse(morning.id()).active()).isTrue();

        // Regerar o mês não recria nem reativa nada.
        scheduleService.update(morning.id(), new ServiceUpdateRequest(null, null, false));
        scheduleService.generate(2031, 4);
        assertThat(scheduleService.getResponse(morning.id()).active()).isFalse();
        assertThat(scheduleService.getMonth(2031, 4, "inactive").services())
                .extracting(ServiceResponse::id).containsExactly(morning.id());
    }

    @Test
    void cultoDesativadoNaoApareceNemAceitaDisponibilidade() {
        List<ServiceResponse> services = scheduleService.generate(2031, 5).month().services();
        ServiceResponse disabled = services.get(0);
        scheduleService.update(disabled.id(), new ServiceUpdateRequest(null, null, false));
        scheduleService.setAvailabilityOpen(2031, 5, true);
        User musician = musician("Músico Teste", false, List.of());

        MyMonthAvailability mine = availabilityService.myMonth(musician.getId(), 2031, 5);
        assertThat(mine.services()).hasSize(services.size() - 1);
        assertThat(mine.services()).noneMatch(s -> s.serviceId().equals(disabled.id()));

        assertThatThrownBy(() -> availabilityService.save(musician.getId(), 2031, 5, List.of(disabled.id())))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void diferenciaQuemNaoRespondeuDeQuemEstaIndisponivel() {
        List<ServiceResponse> services = scheduleService.generate(2031, 6).month().services();
        scheduleService.setAvailabilityOpen(2031, 6, true);
        User answered = musician("Respondeu", false, List.of());
        User silent = musician("Silencioso", false, List.of());
        ServiceResponse sundayMorning = services.stream()
                .filter(s -> s.dayOfWeek().equals("SUNDAY") && s.time().equals(LocalTime.of(10, 0)))
                .findFirst().orElseThrow();

        // Disponível só no domingo de manhã; o domingo à noite fica indisponível.
        MyMonthAvailability saved = availabilityService.save(answered.getId(), 2031, 6, List.of(sundayMorning.id()));

        assertThat(saved.responded()).isTrue();
        assertThat(saved.services()).allMatch(s -> s.available() != null);
        assertThat(saved.services()).filteredOn(s -> Boolean.TRUE.equals(s.available()))
                .extracting(s -> s.serviceId()).containsExactly(sundayMorning.id());

        MyMonthAvailability none = availabilityService.myMonth(silent.getId(), 2031, 6);
        assertThat(none.responded()).isFalse();
        assertThat(none.services()).allMatch(s -> s.available() == null);
    }

    @Autowired
    br.com.escalalouvor.scale.ScaleService scaleService;

    @Test
    void mesFechadoMostraSoOsCultosEmQueOMusicoEstaEscalado() {
        List<ServiceResponse> services = scheduleService.generate(2031, 8).month().services();
        User escalado = musician("Escalado Agosto", true, List.of());
        User outro = musician("Fora da Escala", true, List.of());
        scheduleService.setAvailabilityOpen(2031, 8, true);
        assertThat(availabilityService.myMonth(escalado.getId(), 2031, 8).services()).hasSize(services.size());

        scheduleService.setAvailabilityOpen(2031, 8, false);
        // Escala ainda não publicada: nada aparece.
        assertThat(availabilityService.myMonth(escalado.getId(), 2031, 8).services()).isEmpty();
        assertThat(availabilityService.myMonth(escalado.getId(), 2031, 8).publishedScales()).isZero();

        scaleService.save(services.get(1).id(), List.of(
                new br.com.escalalouvor.scale.ScaleDtos.AssignmentRequest(escalado.getId(), vocal())),
                br.com.escalalouvor.schedule.ScaleStatus.PUBLISHED);
        // Rascunho em outro culto não aparece.
        scaleService.save(services.get(2).id(), List.of(
                new br.com.escalalouvor.scale.ScaleDtos.AssignmentRequest(escalado.getId(), vocal())),
                br.com.escalalouvor.schedule.ScaleStatus.DRAFT);

        MyMonthAvailability closed = availabilityService.myMonth(escalado.getId(), 2031, 8);
        assertThat(closed.open()).isFalse();
        assertThat(closed.services()).extracting(s -> s.serviceId()).containsExactly(services.get(1).id());
        assertThat(closed.services().get(0).myFunctions()).containsExactly("Vocal");
        assertThat(availabilityService.myMonth(outro.getId(), 2031, 8).services()).isEmpty();
    }

    @Test
    void periodoFechadoNaoAceitaAlteracoes() {
        List<ServiceResponse> services = scheduleService.generate(2031, 7).month().services();
        User musician = musician("Atrasado", false, List.of());

        assertThatThrownBy(() -> availabilityService.save(musician.getId(), 2031, 7, List.of(services.get(0).id())))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("fechado");
    }
}
