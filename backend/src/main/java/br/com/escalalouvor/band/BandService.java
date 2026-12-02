package br.com.escalalouvor.band;

import br.com.escalalouvor.band.BandDtos.AdminBandResponse;
import br.com.escalalouvor.band.BandDtos.BandResponse;
import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.user.Role;
import br.com.escalalouvor.user.User;
import br.com.escalalouvor.user.UserRepository;
import java.security.SecureRandom;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BandService {

    // Sem caracteres ambíguos (0/O, 1/l/I) para facilitar a leitura do link.
    private static final String ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 12;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final BandRepository bands;
    private final UserRepository users;

    public BandService(BandRepository bands, UserRepository users) {
        this.bands = bands;
        this.users = users;
    }

    /** A banda da igreja (nesta versão, no máximo uma). */
    @Transactional(readOnly = true)
    public Optional<Band> current() {
        return bands.findFirstByOrderByIdAsc();
    }

    @Transactional(readOnly = true)
    public AdminBandResponse adminView() {
        return current().map(b -> new AdminBandResponse(true, toResponse(b)))
                .orElse(new AdminBandResponse(false, null));
    }

    /** Cria a banda e vincula a ela os usuários existentes. Só pode existir uma banda. */
    @Transactional
    public BandResponse create(String name, Long adminId) {
        if (current().isPresent()) {
            throw ApiException.conflict("A banda da igreja já foi criada. Você pode alterar o nome dela.");
        }
        User admin = users.getReferenceById(adminId);
        Band band = bands.save(new Band(name.trim(), newCode(), admin));
        users.attachUsersWithoutBand(band);
        return toResponse(band);
    }

    @Transactional
    public BandResponse rename(String name) {
        Band band = require();
        band.setName(name.trim());
        return toResponse(band);
    }

    /** Gera um novo link: o anterior deixa de funcionar. */
    @Transactional
    public BandResponse regenerateInvite() {
        Band band = require();
        band.setInviteCode(newCode());
        band.setInviteActive(true);
        br.com.escalalouvor.security.SecurityEvents.info("invite_regenerated", "");
        return toResponse(band);
    }

    @Transactional
    public BandResponse setInviteActive(boolean active) {
        Band band = require();
        band.setInviteActive(active);
        br.com.escalalouvor.security.SecurityEvents.info("invite_active", "active={}", active);
        return toResponse(band);
    }

    /** Banda do convite, se o código existir e estiver ativo. */
    @Transactional(readOnly = true)
    public Band resolveInvite(String code) {
        if (code == null || code.isBlank()) {
            throw ApiException.badRequest("O cadastro de músicos é feito pelo link de convite da banda. Peça o link ao líder de louvor.");
        }
        return bands.findByInviteCode(code.trim())
                .filter(Band::isInviteActive)
                .orElseThrow(() -> ApiException.badRequest(
                        "Este convite é inválido ou foi desativado. Peça um novo link ao líder de louvor."));
    }

    private Band require() {
        return current().orElseThrow(() -> ApiException.notFound("A banda ainda não foi criada."));
    }

    private BandResponse toResponse(Band band) {
        return new BandResponse(band.getId(), band.getName(), band.getInviteCode(), band.isInviteActive(),
                users.countByBandIdAndRole(band.getId(), Role.MUSICIAN), band.getCreatedAt());
    }

    static String newCode() {
        StringBuilder code = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            code.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return code.toString();
    }
}
