package br.com.escalalouvor.availability;

import br.com.escalalouvor.auth.CurrentUser;
import br.com.escalalouvor.availability.AvailabilityDtos.MonthAvailabilityOverview;
import br.com.escalalouvor.availability.AvailabilityDtos.MyMonthAvailability;
import br.com.escalalouvor.availability.AvailabilityDtos.OpenMonth;
import br.com.escalalouvor.availability.AvailabilityDtos.SaveAvailabilityRequest;
import br.com.escalalouvor.availability.AvailabilityDtos.ServiceAvailabilityResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AvailabilityController {

    private final AvailabilityService service;
    private final CurrentUser currentUser;

    public AvailabilityController(AvailabilityService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @GetMapping("/api/me/availability/months")
    List<OpenMonth> openMonths() {
        currentUser.require();
        return service.musicianMonths();
    }

    @GetMapping("/api/me/availability/{year}/{month}")
    MyMonthAvailability myMonth(@PathVariable int year, @PathVariable int month) {
        return service.myMonth(currentUser.require().getId(), year, month);
    }

    @PutMapping("/api/me/availability/{year}/{month}")
    MyMonthAvailability save(@PathVariable int year, @PathVariable int month,
            @Valid @RequestBody SaveAvailabilityRequest request) {
        return service.save(currentUser.require().getId(), year, month, request.availableServiceIds());
    }

    @GetMapping("/api/admin/availability/{year}/{month}")
    MonthAvailabilityOverview overview(@PathVariable int year, @PathVariable int month) {
        return service.overview(year, month);
    }

    @GetMapping("/api/admin/services/{id}/availability")
    ServiceAvailabilityResponse forService(@PathVariable Long id) {
        return service.forService(id);
    }
}
