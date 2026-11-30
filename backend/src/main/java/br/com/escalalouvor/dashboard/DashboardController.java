package br.com.escalalouvor.dashboard;

import br.com.escalalouvor.auth.CurrentUser;
import br.com.escalalouvor.dashboard.DashboardDtos.AdminDashboard;
import br.com.escalalouvor.dashboard.DashboardDtos.MusicianDashboard;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class DashboardController {

    private final DashboardService service;
    private final CurrentUser currentUser;

    public DashboardController(DashboardService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @GetMapping("/api/admin/dashboard")
    AdminDashboard admin() {
        return service.admin();
    }

    @GetMapping("/api/me/dashboard")
    MusicianDashboard musician() {
        return service.musician(currentUser.require().getId());
    }
}
