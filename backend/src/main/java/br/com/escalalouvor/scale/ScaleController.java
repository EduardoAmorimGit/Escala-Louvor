package br.com.escalalouvor.scale;

import br.com.escalalouvor.auth.CurrentUser;
import br.com.escalalouvor.repertoire.RepertoireDtos.MyKeyRequest;
import br.com.escalalouvor.repertoire.RepertoireDtos.RepertoireItem;
import br.com.escalalouvor.repertoire.RepertoireDtos.SingerKey;
import br.com.escalalouvor.repertoire.RepertoireDtos.SaveRepertoireRequest;
import br.com.escalalouvor.repertoire.RepertoireService;
import br.com.escalalouvor.scale.ScaleDtos.SaveScaleRequest;
import br.com.escalalouvor.scale.ScaleDtos.ScaleResponse;
import br.com.escalalouvor.scale.ScaleDtos.StatusRequest;
import br.com.escalalouvor.scale.ServiceDetailDtos.MyScaleEntry;
import br.com.escalalouvor.scale.ServiceDetailDtos.ServiceDetail;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ScaleController {

    private final ScaleService scaleService;
    private final RepertoireService repertoireService;
    private final ServiceDetailService detailService;
    private final CurrentUser currentUser;

    public ScaleController(ScaleService scaleService, RepertoireService repertoireService,
            ServiceDetailService detailService, CurrentUser currentUser) {
        this.scaleService = scaleService;
        this.repertoireService = repertoireService;
        this.detailService = detailService;
        this.currentUser = currentUser;
    }

    // ----- Administrador -----

    @GetMapping("/api/admin/services/{id}/scale")
    ScaleResponse scale(@PathVariable Long id) {
        return scaleService.get(id);
    }

    @PutMapping("/api/admin/services/{id}/scale")
    ScaleResponse saveScale(@PathVariable Long id, @Valid @RequestBody SaveScaleRequest request) {
        return scaleService.save(id, request.assignments(), request.status());
    }

    @PutMapping("/api/admin/services/{id}/scale/status")
    ScaleResponse scaleStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest request) {
        return scaleService.setStatus(id, request.status());
    }

    @GetMapping("/api/admin/services/{id}/repertoire")
    List<RepertoireItem> repertoire(@PathVariable Long id) {
        return repertoireService.list(id);
    }

    @PutMapping("/api/admin/services/{id}/repertoire")
    List<RepertoireItem> saveRepertoire(@PathVariable Long id, @Valid @RequestBody SaveRepertoireRequest request) {
        return repertoireService.save(id, request.items());
    }

    @GetMapping("/api/admin/services/{id}/detail")
    ServiceDetail adminDetail(@PathVariable Long id) {
        return detailService.forAdmin(id);
    }

    @GetMapping("/api/admin/singer-keys")
    List<SingerKey> singerKeys() {
        return repertoireService.singerKeys();
    }

    // ----- Músico -----

    @GetMapping("/api/me/scales")
    List<MyScaleEntry> myScales() {
        return detailService.myUpcoming(currentUser.require().getId());
    }

    @GetMapping("/api/me/services/{id}")
    ServiceDetail myService(@PathVariable Long id) {
        return detailService.forMusician(id, currentUser.require().getId());
    }

    /** Escalado sem ter marcado disponibilidade: confirma ou recusa a participação. */
    @org.springframework.web.bind.annotation.PostMapping("/api/me/services/{id}/participation")
    org.springframework.http.ResponseEntity<ServiceDetail> participation(@PathVariable Long id,
            @Valid @RequestBody ServiceDetailDtos.ParticipationRequest request) {
        ServiceDetail detail = detailService.answerParticipation(id, currentUser.require().getId(), request.participate());
        return detail == null ? org.springframework.http.ResponseEntity.noContent().build()
                : org.springframework.http.ResponseEntity.ok(detail);
    }

    /** O cantor altera o próprio tom em uma música do culto em que está escalado. */
    @PutMapping("/api/me/services/{id}/repertoire/{entryId}/key")
    ServiceDetail changeMyKey(@PathVariable Long id, @PathVariable Long entryId,
            @Valid @RequestBody MyKeyRequest request) {
        Long userId = currentUser.require().getId();
        detailService.forMusician(id, userId);
        repertoireService.changeOwnKey(id, entryId, userId, request.key());
        return detailService.forMusician(id, userId);
    }
}
