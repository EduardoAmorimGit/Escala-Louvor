package br.com.escalalouvor.instrument;

import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.instrument.InstrumentDtos.InstrumentRequest;
import br.com.escalalouvor.instrument.InstrumentDtos.InstrumentResponse;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InstrumentService {

    private final InstrumentRepository instruments;

    public InstrumentService(InstrumentRepository instruments) {
        this.instruments = instruments;
    }

    @Transactional(readOnly = true)
    public List<InstrumentResponse> listActive() {
        return instruments.findByActiveTrueOrderByDisplayOrderAscNameAsc().stream().map(InstrumentResponse::of).toList();
    }

    @Transactional(readOnly = true)
    public List<InstrumentResponse> listAll() {
        return instruments.findAllByOrderByDisplayOrderAscNameAsc().stream().map(InstrumentResponse::of).toList();
    }

    @Transactional
    public InstrumentResponse create(InstrumentRequest request) {
        String name = request.name().trim();
        if (instruments.existsByNameIgnoringId(name, null)) {
            throw ApiException.conflict("Já existe um instrumento com esse nome.");
        }
        int order = request.displayOrder() != null ? request.displayOrder() : (int) instruments.count() + 1;
        Instrument instrument = new Instrument(name, order);
        if (request.active() != null) {
            instrument.setActive(request.active());
        }
        return InstrumentResponse.of(instruments.save(instrument));
    }

    @Transactional
    public InstrumentResponse update(Long id, InstrumentRequest request) {
        Instrument instrument = get(id);
        String name = request.name().trim();
        if (instruments.existsByNameIgnoringId(name, id)) {
            throw ApiException.conflict("Já existe um instrumento com esse nome.");
        }
        instrument.setName(name);
        if (request.displayOrder() != null) {
            instrument.setDisplayOrder(request.displayOrder());
        }
        if (request.active() != null) {
            if (instrument.isVocal() && !request.active()) {
                throw ApiException.badRequest("O Vocal não pode ser desativado: ele é usado na escala e no repertório.");
            }
            instrument.setActive(request.active());
        }
        return InstrumentResponse.of(instrument);
    }

    public Instrument get(Long id) {
        return instruments.findById(id).orElseThrow(() -> ApiException.notFound("Instrumento não encontrado."));
    }

    /** Instrumentos ativos com os ids informados; ids inexistentes ou inativos geram erro. */
    public Set<Instrument> resolveActive(Collection<Long> ids) {
        return resolve(ids, Set.of());
    }

    /**
     * Como {@link #resolveActive}, mas aceita instrumentos já desativados que o músico possui:
     * desativar um instrumento não pode impedir o músico de salvar o próprio cadastro.
     */
    public Set<Instrument> resolve(Collection<Long> ids, Set<Instrument> alreadyHeld) {
        if (ids == null || ids.isEmpty()) {
            return new HashSet<>();
        }
        Set<Long> unique = new HashSet<>(ids);
        List<Instrument> found = instruments.findAllById(unique);
        Set<Long> heldIds = new HashSet<>();
        alreadyHeld.forEach(i -> heldIds.add(i.getId()));
        if (found.size() != unique.size() || found.stream().anyMatch(i -> !i.isActive() && !heldIds.contains(i.getId()))) {
            throw ApiException.badRequest("Um ou mais instrumentos selecionados não estão disponíveis.");
        }
        return new HashSet<>(found);
    }
}
