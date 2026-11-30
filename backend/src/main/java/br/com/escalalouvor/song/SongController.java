package br.com.escalalouvor.song;

import br.com.escalalouvor.song.SongDtos.SongRequest;
import br.com.escalalouvor.song.SongDtos.SongResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/songs")
public class SongController {

    private final SongService service;

    public SongController(SongService service) {
        this.service = service;
    }

    @GetMapping
    List<SongResponse> search(@RequestParam(required = false) String q) {
        return service.search(q);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    SongResponse create(@Valid @RequestBody SongRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    SongResponse update(@PathVariable Long id, @Valid @RequestBody SongRequest request) {
        return service.update(id, request);
    }

    @PutMapping("/{id}/singer-keys/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void setSingerKey(@PathVariable Long id, @PathVariable Long userId,
            @Valid @RequestBody SongDtos.SingerKeyRequest request) {
        service.setSingerKey(id, userId, request.key());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
