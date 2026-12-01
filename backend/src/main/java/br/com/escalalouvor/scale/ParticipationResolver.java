package br.com.escalalouvor.scale;

import br.com.escalalouvor.availability.AvailabilityRepository;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Calcula a participação de cada músico escalado em um culto. */
@Component
public class ParticipationResolver {

    private final AvailabilityRepository availabilities;

    public ParticipationResolver(AvailabilityRepository availabilities) {
        this.availabilities = availabilities;
    }

    public Map<Long, Participation> resolve(Long serviceId, List<ScaleAssignment> rows) {
        Set<Long> available = availabilities.findByService(serviceId).stream()
                .filter(a -> a.isAvailable())
                .map(a -> a.getUser().getId())
                .collect(Collectors.toSet());
        Map<Long, Participation> result = new HashMap<>();
        for (ScaleAssignment a : rows) {
            Long userId = a.getUser().getId();
            Participation p = a.isDeclined() ? Participation.DECLINED
                    : available.contains(userId) ? Participation.CONFIRMED : Participation.PENDING;
            result.merge(userId, p, (x, y) -> x == Participation.DECLINED || y == Participation.DECLINED
                    ? Participation.DECLINED : x);
        }
        return result;
    }
}
