
package com.cloudvault.backend.auth;

import com.cloudvault.backend.user.UserEntity;
import com.cloudvault.backend.user.UserRepository;

import java.util.Locale;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse register(
            @RequestBody RegisterRequest request) {

        if (request.email() == null ||
                request.password() == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Email and password required");
        }

        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (email.isBlank() || email.length() > 320 ||
                !email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid email");
        }

        if (request.password().length() < 12 ||
                request.password().length() > 72) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Password must be 12-72 characters");
        }

        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Email already registered");
        }

        String hash = passwordEncoder.encode(request.password());

        UserEntity user = new UserEntity(email, hash);

        try {
            UserEntity saved = userRepository.saveAndFlush(user);
            return new UserResponse(saved.getId(), saved.getEmail());
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Email already registered");
        }
    }
}
