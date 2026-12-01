package br.com.escalalouvor.repertoire;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.escalalouvor.IntegrationTest;
import br.com.escalalouvor.auth.TokenService;
import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.repertoire.RepertoireDtos.RepertoireItem;
import br.com.escalalouvor.repertoire.RepertoireDtos.RepertoireItemRequest;
import br.com.escalalouvor.repertoire.RepertoireDtos.VocalistRequest;
import br.com.escalalouvor.scale.ScaleDtos.AssignmentRequest;
import br.com.escalalouvor.scale.ScaleService;
import br.com.escalalouvor.schedule.ScaleStatus;
import br.com.escalalouvor.schedule.ScheduleDtos.ServiceResponse;
import br.com.escalalouvor.schedule.ScheduleService;
import br.com.escalalouvor.song.Song;
import br.com.escalalouvor.song.SongRepository;
import br.com.escalalouvor.user.User;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@AutoConfigureMockMvc
class SingerKeyIT extends IntegrationTest {

    @Autowired
    RepertoireService repertoireService;

    @Autowired
    ScheduleService scheduleService;

    @Autowired
    ScaleService scaleService;

    @Autowired
    SongRepository songs;

    @Autowired
    TokenService tokenService;

    @Autowired
    MockMvc mvc;

    private Song song(String title) {
        Song song = new Song(title);
        song.setOriginalKey("G");
        return songs.save(song);
    }

    @Test
    void tomDaMusicaEOTomDoCantorEscolhido() {
        List<ServiceResponse> services = scheduleService.generate(2033, 5).month().services();
        Song song = song("Música do Tom " + unique("s"));
        User maria = musician("Maria Tom", true, List.of());
        User ana = musician("Ana Tom", true, List.of());
        services.subList(0, 3).forEach(sv -> available(sv.id(), maria, ana));

        // Solo: o tom informado vira o tom da Maria nesta música.
        RepertoireItem solo = repertoireService.save(services.get(0).id(), List.of(new RepertoireItemRequest(
                song.getId(), "A", null, null, List.of(new VocalistRequest(maria.getId(), null))))).get(0);
        assertThat(solo.key()).isEqualTo("A");

        // Só um cantor por música.
        assertThatThrownBy(() -> repertoireService.save(services.get(1).id(), List.of(new RepertoireItemRequest(
                song.getId(), "E", null, null,
                List.of(new VocalistRequest(maria.getId(), null), new VocalistRequest(ana.getId(), null))))))
                .isInstanceOf(Exception.class);

        // De volta ao solo, sem informar o tom: usa o tom guardado da Maria.
        RepertoireItem again = repertoireService.save(services.get(2).id(), List.of(new RepertoireItemRequest(
                song.getId(), null, null, null, List.of(new VocalistRequest(maria.getId(), null))))).get(0);
        assertThat(again.key()).isEqualTo("A");
    }

    @Test
    void cantorPodeMudarSoOProprioTom() throws Exception {
        ServiceResponse service = scheduleService.generate(2033, 6).month().services().get(0);
        Song song = song("Música do Cantor " + unique("s"));
        User maria = musician("Maria Canta", true, List.of());
        User joao = musician("João Escalado", true, List.of());
        available(service.id(), maria, joao);
        scaleService.save(service.id(), List.of(new AssignmentRequest(maria.getId(), vocal()),
                new AssignmentRequest(joao.getId(), vocal())), ScaleStatus.PUBLISHED);
        RepertoireItem item = repertoireService.save(service.id(), List.of(new RepertoireItemRequest(song.getId(), "C",
                null, null, List.of(new VocalistRequest(maria.getId(), null))))).get(0);

        String body = "{\"key\":\"Bb\"}";
        mvc.perform(put("/api/me/services/" + service.id() + "/repertoire/" + item.id() + "/key")
                        .header("Authorization", "Bearer " + tokenService.issue(maria).value())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.repertoire[0].key").value("Bb"));

        // João está escalado, mas não canta esta música: não pode mudar o tom.
        mvc.perform(put("/api/me/services/" + service.id() + "/repertoire/" + item.id() + "/key")
                        .header("Authorization", "Bearer " + tokenService.issue(joao).value())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());

        // O tom novo vira o padrão da Maria nesta música.
        assertThat(repertoireService.singerKeys())
                .filteredOn(k -> k.songId().equals(song.getId()) && k.userId().equals(maria.getId()))
                .extracting(RepertoireDtos.SingerKey::key).containsExactly("Bb");

    }

    @Autowired
    br.com.escalalouvor.song.SongService songService;

    @Test
    void tomDoBancoDeMusicasValeEmTodosOsCultos() {
        List<ServiceResponse> services = scheduleService.generate(2033, 8).month().services();
        Song song = song("Música do Banco " + unique("s"));
        User bia = musician("Bia Banco", true, List.of());
        available(services.get(0).id(), bia);
        songService.setSingerKey(song.getId(), bia.getId(), "E");

        RepertoireItem item = repertoireService.save(services.get(0).id(), List.of(new RepertoireItemRequest(
                song.getId(), null, null, null, List.of(new VocalistRequest(bia.getId(), null))))).get(0);
        assertThat(item.key()).isEqualTo("E");

        // Mudar no banco muda o que aparece no culto já montado.
        songService.setSingerKey(song.getId(), bia.getId(), "F#m");
        assertThat(repertoireService.list(services.get(0).id()).get(0).key()).isEqualTo("F#m");
        assertThat(songService.search(song.getTitle()).get(0).singerKeys())
                .extracting(br.com.escalalouvor.song.SongDtos.SingerKeyRef::key).containsExactly("F#m");

        // Tom vazio remove; quem não canta não recebe tom.
        songService.setSingerKey(song.getId(), bia.getId(), "");
        assertThat(songService.search(song.getTitle()).get(0).singerKeys()).isEmpty();
        User semVocal = musician("Sem Vocal", false, List.of());
        assertThatThrownBy(() -> songService.setSingerKey(song.getId(), semVocal.getId(), "C"))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void soPodeCantarQuemMarcouDisponibilidade() {
        ServiceResponse service = scheduleService.generate(2033, 9).month().services().get(0);
        Song song = song("Música Disponível " + unique("s"));
        User disponivel = musician("Disponível", true, List.of());
        User semResposta = musician("Sem Resposta", true, List.of());
        available(service.id(), disponivel);

        assertThatThrownBy(() -> repertoireService.save(service.id(), List.of(new RepertoireItemRequest(song.getId(),
                "C", null, null, List.of(new VocalistRequest(semResposta.getId(), null))))))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("disponibilidade");
        assertThat(repertoireService.save(service.id(), List.of(new RepertoireItemRequest(song.getId(), "C", null, null,
                List.of(new VocalistRequest(disponivel.getId(), null))))).get(0).vocalists()).hasSize(1);
    }

    @Test
    void mesmaMusicaNaoSeRepeteNoRepertorio() {
        ServiceResponse service = scheduleService.generate(2033, 10).month().services().get(0);
        Song song = song("Música Única " + unique("s"));
        assertThatThrownBy(() -> repertoireService.save(service.id(), List.of(
                new RepertoireItemRequest(song.getId(), null, null, null, List.of()),
                new RepertoireItemRequest(song.getId(), null, null, null, List.of()))))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("já está neste repertório");
    }

    @Test
    void mesmoCantorDuasVezesNaMesmaMusicaERecusado() {
        ServiceResponse service = scheduleService.generate(2033, 7).month().services().get(0);
        Song song = song("Música Duplicada " + unique("s"));
        User maria = musician("Maria Dup", true, List.of());
        assertThatThrownBy(() -> repertoireService.save(service.id(), List.of(new RepertoireItemRequest(song.getId(),
                null, null, null, List.of(new VocalistRequest(maria.getId(), "A"), new VocalistRequest(maria.getId(), "B"))))))
                .isInstanceOf(ApiException.class);
    }
}
