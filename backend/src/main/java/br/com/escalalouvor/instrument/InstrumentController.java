package br.com.escalalouvor.instrument;

import br.com.escalalouvor.instrument.InstrumentDtos.InstrumentRequest;
import br.com.escalalouvor.instrument.InstrumentDtos.InstrumentResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class InstrumentController {

    private final InstrumentService service;

    public InstrumentController(InstrumentService service) {
        this.service = service;
    }

    /** Lista pública (também usada no cadastro): somente instrumentos ativos. */
    @GetMapping("/api/public/instruments")
    List<InstrumentResponse> listPublic() {
        return service.listActive();
    }

    @GetMapping("/api/admin/instruments")
    List<InstrumentResponse> listAll() {
        return service.listAll();
    }

    @PostMapping("/api/admin/instruments")
    @ResponseStatus(HttpStatus.CREATED)
    InstrumentResponse create(@Valid @RequestBody InstrumentRequest request) {
        return service.create(request);
    }

    @PutMapping("/api/admin/instruments/{id}")
    InstrumentResponse update(@PathVariable Long id, @Valid @RequestBody InstrumentRequest request) {
        return service.update(id, request);
    }
}
