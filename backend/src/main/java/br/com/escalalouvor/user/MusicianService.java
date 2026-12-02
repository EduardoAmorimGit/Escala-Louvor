package br.com.escalalouvor.user;

import br.com.escalalouvor.band.BandRepository;
import br.com.escalalouvor.common.ApiException;
import br.com.escalalouvor.instrument.InstrumentService;
import br.com.escalalouvor.user.MusicianDtos.AdminMusicianRequest;
import br.com.escalalouvor.user.MusicianDtos.MusicianResponse;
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
            String phone, boolean active) {
    }

    /** Cria sempre um usuário com perfil MUSICIAN. */
    @Transactional
    public User createMusician(MusicianData data) {
        String email = normalizeEmail(data.email());
        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("Já existe uma conta com esse e-mail.");
        }
        br.com.escalalouvor.common.Passwords.validateNew(data.password());
        User user = new User(data.fullName().trim(), email, passwordEncoder.encode(data.password()), Role.MUSICIAN);
        user.setActive(data.active());
        // Nesta versão há uma única banda: todo músico novo entra nela.
        bands.findFirstByOrderByIdAsc().ifPresent(user::setBand);
        users.save(user);
        MusicianProfile profile = new MusicianProfile(user);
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
    public MusicianResponse adminUpdate(Long userId, AdminMusicianRequest request) {
        MusicianProfile profile = profile(userId);
        User user = profile.getUser();
        applyCommon(profile, request.fullName(), request.email(), request.phone(), request.instrumentIds());
        if (request.active() != null) {
            logActiveChange(user, request.active());
            user.setActive(request.active());
        }
        return MusicianResponse.of(profile);
    }

    @Transactional
    public MusicianResponse setActive(Long userId, boolean active) {
        MusicianProfile profile = profile(userId);
        logActiveChange(profile.getUser(), active);
        profile.getUser().setActive(active);
        return MusicianResponse.of(profile);
    }

    @Transactional
    public MusicianResponse updateOwnProfile(Long userId, ProfileRequest request) {
        MusicianProfile profile = profile(userId);
        User user = profile.getUser();
        if (!normalizeEmail(request.email()).equals(user.getEmail())) {
            String password = request.currentPassword();
            if (password == null || password.isBlank() || br.com.escalalouvor.common.Passwords.tooLong(password)
                    || !passwordEncoder.matches(password, user.getPasswordHash())) {
                throw ApiException.badRequest("Para trocar o e-mail, confirme sua senha atual.");
            }
        }
        applyCommon(profile, request.fullName(), request.email(), request.phone(), request.instrumentIds());
        return MusicianResponse.of(profile);
    }

    private void applyCommon(MusicianProfile profile, String fullName, String email, String phone,
            List<Long> instrumentIds) {
        User user = profile.getUser();
        String normalized = normalizeEmail(email);
        if (users.existsByEmailIgnoreCaseAndIdNot(normalized, user.getId())) {
            throw ApiException.conflict("Já existe uma conta com esse e-mail.");
        }
        if (!normalized.equals(user.getEmail())) {
            br.com.escalalouvor.security.SecurityEvents.info("email_changed", "userId={}", user.getId());
        }
        user.setFullName(fullName.trim());
        user.setEmail(normalized);
        profile.setPhone(blankToNull(phone));
        profile.replaceInstruments(instrumentService.resolve(instrumentIds, profile.getInstruments()));
    }

    private static void logActiveChange(User user, boolean active) {
        if (user.isActive() != active) {
            br.com.escalalouvor.security.SecurityEvents.info("account_active", "userId={} active={}", user.getId(), active);
        }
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
