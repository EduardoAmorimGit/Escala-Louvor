package br.com.escalalouvor.band;

import br.com.escalalouvor.auth.CurrentUser;
import br.com.escalalouvor.band.BandDtos.AdminBandResponse;
import br.com.escalalouvor.band.BandDtos.BandRequest;
import br.com.escalalouvor.band.BandDtos.BandResponse;
import br.com.escalalouvor.band.BandDtos.InvitePreview;
import br.com.escalalouvor.band.BandDtos.InviteStatusRequest;
import br.com.escalalouvor.band.BandDtos.PublicBand;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class BandController {

    private final BandService service;
    private final CurrentUser currentUser;

    public BandController(BandService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    /** Nome da banda para personalizar login e painéis (null enquanto não for criada). */
    @GetMapping("/api/public/band")
    PublicBand publicBand() {
        return new PublicBand(service.current().map(Band::getName).orElse(null));
    }

    @GetMapping("/api/public/invites/{code}")
    InvitePreview invite(@PathVariable String code) {
        return new InvitePreview(service.resolveInvite(code).getName());
    }

    @GetMapping("/api/admin/band")
    AdminBandResponse get() {
        return service.adminView();
    }

    @PostMapping("/api/admin/band")
    @ResponseStatus(HttpStatus.CREATED)
    BandResponse create(@Valid @RequestBody BandRequest request) {
        return service.create(request.name(), currentUser.require().getId());
    }

    @PutMapping("/api/admin/band")
    BandResponse rename(@Valid @RequestBody BandRequest request) {
        return service.rename(request.name());
    }

    @PostMapping("/api/admin/band/invite/regenerate")
    BandResponse regenerate() {
        return service.regenerateInvite();
    }

    @PutMapping("/api/admin/band/invite")
    BandResponse inviteStatus(@Valid @RequestBody InviteStatusRequest request) {
        return service.setInviteActive(request.active());
    }
}
