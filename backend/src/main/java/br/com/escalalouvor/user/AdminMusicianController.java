package br.com.escalalouvor.user;

import br.com.escalalouvor.user.MusicianDtos.ActiveRequest;
import br.com.escalalouvor.user.MusicianDtos.AdminMusicianRequest;
import br.com.escalalouvor.user.MusicianDtos.MusicianResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/musicians")
public class AdminMusicianController {

    private final MusicianService service;

    public AdminMusicianController(MusicianService service) {
        this.service = service;
    }

    @GetMapping
    List<MusicianResponse> list(@RequestParam(required = false) String q,
            @RequestParam(required = false) Long instrumentId,
            @RequestParam(required = false) Boolean vocal,
            @RequestParam(required = false) Boolean active) {
        return service.list(q, instrumentId, vocal, active);
    }

    @GetMapping("/{id}")
    MusicianResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    MusicianResponse create(@Valid @RequestBody AdminMusicianRequest request) {
        return service.adminCreate(request);
    }

    @PutMapping("/{id}")
    MusicianResponse update(@PathVariable Long id, @Valid @RequestBody AdminMusicianRequest request) {
        return service.adminUpdate(id, request);
    }

    @PatchMapping("/{id}/active")
    MusicianResponse setActive(@PathVariable Long id, @RequestBody ActiveRequest request) {
        return service.setActive(id, request.active());
    }
}
