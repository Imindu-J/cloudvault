package com.cloudvault.backend.user;

import com.cloudvault.backend.auth.UserResponse;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final CurrentUserService currentUser;

    public UserController(CurrentUserService currentUser) {
        this.currentUser = currentUser;
    }

    @GetMapping("/me")
    public UserResponse me() {
        UserEntity user = currentUser.requireUser();
        return new UserResponse(user.getId(), user.getEmail());
    }
}
