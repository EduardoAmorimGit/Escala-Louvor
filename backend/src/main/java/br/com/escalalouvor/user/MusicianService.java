package br.com.escalalouvor.user;

import br.com.escalalouvor.band.BandRepository;
import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.instrument.InstrumentService;
import br.com.escalalouvor.user.MusicianDtos.AdminMusicianRequest;
import br.com.escalalouvor.user.MusicianDtos.MusicianResponse;
import br.com.escalalouvor.user.MusicianDtos.PasswordChangeRequest;
import br.com.escalalouvor.user.MusicianDtos.ProfileRequest;
import java.util.List;
import java.util.Locale;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MusicianService {

    private final UserRepository users;
    private final MusicianProfileRepository profiles;
    private final InstrumentService instrumentService;
    private final PasswordEncoder passwordEncoder;
    private final BandRepository bands;

    public MusicianService(UserRepository users, MusicianProfileRepository profiles,
            InstrumentService instrumentService, PasswordEncoder passwordEncoder, BandRepository bands) {
        this.users = users;
        this.profiles = profiles;
        this.instrumentService = instrumentService;
        this.passwordEncoder = passwordEncoder;
        this.bands = bands;
    }

    public record MusicianData(String fullName, String email, String password, List<Long> instrumentIds,
            boolean singsVocal, String phone, boolean active) {
    }

    /** Cria sempre um usuário com perfil MUSICIAN. */
    @Transactional
    public User createMusician(MusicianData data) {
        String email = normalizeEmail(data.email());
        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("Já existe uma conta com esse e-mail.");
        }
        if (data.password() == null || data.password().length() < 6) {
            throw ApiException.badRequest("A senha deve ter pelo menos 6 caracteres.");
        }
        User user = new User(data.fullName().trim(), email, passwordEncoder.encode(data.password()), Role.MUSICIAN);
        user.setActive(data.active());
        // Nesta versão há uma única banda: todo músico novo entra nela.
        bands.findFirstByOrderByIdAsc().ifPresent(user::setBand);
        users.save(user);
        MusicianProfile profile = new MusicianProfile(user);
        profile.setSingsVocal(data.singsVocal());
        profile.setPhone(blankToNull(data.phone()));
        profile.replaceInstruments(instrumentService.resolveActive(data.instrumentIds()));
        profiles.save(profile);
        return user;
    }

    @Transactional(readOnly = true)
    public List<MusicianResponse> list(String query, Long instrumentId, Boolean vocal, Boolean active) {
        String q = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        return profiles.findAllWithDetails().stream()
                .filter(p -> q.isEmpty() || p.getUser().getFullName().toLowerCase(Locale.ROOT).contains(q)
                        || p.getUser().getEmail().toLowerCase(Locale.ROOT).contains(q))
                .filter(p -> instrumentId == null || p.plays(instrumentId))
                .filter(p -> vocal == null || p.isSingsVocal() == vocal)
                .filter(p -> active == null || p.getUser().isActive() == active)
                .map(MusicianResponse::of)
                .toList();
    }

    @Transactional(readOnly = true)
    public MusicianResponse get(Long userId) {
        return MusicianResponse.of(profile(userId));
    }

    @Transactional
    public MusicianResponse adminCreate(AdminMusicianRequest request) {
        User user = createMusician(new MusicianData(request.fullName(), request.email(), request.password(),
                request.instrumentIds(), request.singsVocal(), request.phone(),
                request.active() == null || request.active()));
        return MusicianResponse.of(profile(user.getId()));
    }

    @Transactional
    public MusicianResponse adminUpdate(Long userId, AdminMusicianRequest request) {
        MusicianProfile profile = profile(userId);
        User user = profile.getUser();
        applyCommon(profile, request.fullName(), request.email(), request.phone(), request.instrumentIds(),
                request.singsVocal());
        if (request.password() != null && !request.password().isBlank()) {
            if (request.password().length() < 6) {
                throw ApiException.badRequest("A senha deve ter pelo menos 6 caracteres.");
            }
            user.setPasswordHash(passwordEncoder.encode(request.password()));
        }
        if (request.active() != null) {
            user.setActive(request.active());
        }
        return MusicianResponse.of(profile);
    }

    @Transactional
    public MusicianResponse setActive(Long userId, boolean active) {
        MusicianProfile profile = profile(userId);
        profile.getUser().setActive(active);
        return MusicianResponse.of(profile);
    }

    @Transactional
    public MusicianResponse updateOwnProfile(Long userId, ProfileRequest request) {
        MusicianProfile profile = profile(userId);
        applyCommon(profile, request.fullName(), request.email(), request.phone(), request.instrumentIds(),
                request.singsVocal());
        return MusicianResponse.of(profile);
    }

    @Transactional
    public void changeOwnPassword(Long userId, PasswordChangeRequest request) {
        User user = users.findById(userId).orElseThrow(() -> ApiException.notFound("Usuário não encontrado."));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("A senha atual está incorreta.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
    }

    private void applyCommon(MusicianProfile profile, String fullName, String email, String phone,
            List<Long> instrumentIds, boolean singsVocal) {
        User user = profile.getUser();
        String normalized = normalizeEmail(email);
        if (users.existsByEmailIgnoreCaseAndIdNot(normalized, user.getId())) {
            throw ApiException.conflict("Já existe uma conta com esse e-mail.");
        }
        user.setFullName(fullName.trim());
        user.setEmail(normalized);
        profile.setPhone(blankToNull(phone));
        profile.setSingsVocal(singsVocal);
        profile.replaceInstruments(instrumentService.resolveActive(instrumentIds));
    }

    private MusicianProfile profile(Long userId) {
        return profiles.findByUserId(userId).orElseThrow(() -> ApiException.notFound("Músico não encontrado."));
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
