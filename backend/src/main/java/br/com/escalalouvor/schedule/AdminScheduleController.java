package br.com.escalalouvor.schedule;

import br.com.escalalouvor.schedule.ScheduleDtos.AvailabilityWindowRequest;
import br.com.escalalouvor.schedule.ScheduleDtos.GenerateResponse;
import br.com.escalalouvor.schedule.ScheduleDtos.MonthResponse;
import br.com.escalalouvor.schedule.ScheduleDtos.ServiceResponse;
import br.com.escalalouvor.schedule.ScheduleDtos.ServiceUpdateRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminScheduleController {

    private final ScheduleService service;

    public AdminScheduleController(ScheduleService service) {
        this.service = service;
    }

    @GetMapping("/months/{year}/{month}")
    MonthResponse month(@PathVariable int year, @PathVariable int month,
            @RequestParam(required = false) String status) {
        return service.getMonth(year, month, status);
    }

    @PostMapping("/months/{year}/{month}/generate")
    GenerateResponse generate(@PathVariable int year, @PathVariable int month) {
        return service.generate(year, month);
    }

    @PutMapping("/months/{year}/{month}/availability-window")
    MonthResponse availabilityWindow(@PathVariable int year, @PathVariable int month,
            @Valid @RequestBody AvailabilityWindowRequest request) {
        return service.setAvailabilityOpen(year, month, request.open());
    }

    @GetMapping("/services/{id}")
    ServiceResponse get(@PathVariable Long id) {
        return service.getResponse(id);
    }

    @PatchMapping("/services/{id}")
    ServiceResponse update(@PathVariable Long id, @Valid @RequestBody ServiceUpdateRequest request) {
        return service.update(id, request);
    }
}
