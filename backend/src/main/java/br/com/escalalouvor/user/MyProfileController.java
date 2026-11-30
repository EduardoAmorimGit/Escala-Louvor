package br.com.escalalouvor.user;

import br.com.escalalouvor.auth.CurrentUser;
import br.com.escalalouvor.user.MusicianDtos.MusicianResponse;
import br.com.escalalouvor.user.MusicianDtos.PasswordChangeRequest;
import br.com.escalalouvor.user.MusicianDtos.ProfileRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** O músico só lê e altera o próprio cadastro: o id vem sempre do token. */
@RestController
@RequestMapping("/api/me")
public class MyProfileController {

    private final MusicianService service;
    private final CurrentUser currentUser;

    public MyProfileController(MusicianService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @GetMapping("/profile")
    MusicianResponse get() {
        return service.get(currentUser.require().getId());
    }

    @PutMapping("/profile")
    MusicianResponse update(@Valid @RequestBody ProfileRequest request) {
        return service.updateOwnProfile(currentUser.require().getId(), request);
    }

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void changePassword(@Valid @RequestBody PasswordChangeRequest request) {
        service.changeOwnPassword(currentUser.require().getId(), request);
    }
}
