package br.com.escalalouvor.dashboard;

import br.com.escalalouvor.scale.ServiceDetailDtos.MyScaleEntry;
import br.com.escalalouvor.schedule.ScheduleDtos.ServiceResponse;
import java.util.List;

public final class DashboardDtos {

    private DashboardDtos() {
    }

    public record OpenMonthStatus(int year, int month, long pendingMusicians, boolean responded) {
    }

    public record AdminDashboard(List<ServiceResponse> upcomingServices, long musiciansTotal, long musiciansActive,
            long pendingResponses, long unpublishedScales, List<OpenMonthStatus> openMonths) {
    }

    public record Notice(String level, String message) {
    }

    public record MusicianDashboard(MyScaleEntry nextScale, List<MyScaleEntry> publishedScales,
            List<OpenMonthStatus> openMonths, List<Notice> notices) {
    }
}
