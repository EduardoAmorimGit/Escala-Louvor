package br.com.escalalouvor.scale;

import br.com.escalalouvor.repertoire.RepertoireDtos.RepertoireItem;
import br.com.escalalouvor.schedule.ScheduleDtos.ServiceResponse;
import java.util.List;

public final class ServiceDetailDtos {

    private ServiceDetailDtos() {
    }

    public record FunctionRef(String name, boolean vocal) {
    }

    /** participation: para o líder, mostra quem ainda precisa confirmar ou recusou. */
    public record TeamMember(Long userId, String fullName, List<FunctionRef> functions, Participation participation) {
    }

    /** myParticipation: situação do músico que está vendo (nulo para o líder). */
    public record ServiceDetail(ServiceResponse service, List<TeamMember> team, List<RepertoireItem> repertoire,
            List<String> myFunctions, Participation myParticipation) {
    }

    public record MyScaleEntry(ServiceResponse service, List<String> myFunctions, int teamSize, int songCount,
            Participation participation) {
    }

    public record ParticipationRequest(@jakarta.validation.constraints.NotNull(message = "Informe se vai participar.") Boolean participate) {
    }
}
