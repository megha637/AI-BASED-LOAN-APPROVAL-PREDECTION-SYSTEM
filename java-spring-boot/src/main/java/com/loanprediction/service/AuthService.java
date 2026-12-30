package com.loanprediction.service;

import com.loanprediction.config.JwtUtil;
import com.loanprediction.dto.AuthResponse;
import com.loanprediction.dto.LoginRequest;
import com.loanprediction.dto.RegisterRequest;
import com.loanprediction.exception.BadRequestException;
import com.loanprediction.model.Role;
import com.loanprediction.model.User;
import com.loanprediction.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    public AuthResponse register(RegisterRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new BadRequestException("An account with this email already exists.");
        }

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(Role.USER);

        Long id = userRepository.save(user);
        String token = jwtUtil.generateToken(id, normalizedEmail, Role.USER);
        return new AuthResponse(
            token,
            new AuthResponse.UserSummary(id, user.getFullName(), normalizedEmail, Role.USER, Instant.now())
        );
    }

    public AuthResponse login(LoginRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        User user = userRepository.findByEmail(normalizedEmail)
            .orElseThrow(() -> new BadRequestException("Invalid email or password."));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new BadRequestException("Invalid email or password.");
        }

        String token = jwtUtil.generateToken(user.getId(), user.getEmail(), user.getRole());
        return new AuthResponse(
            token,
            new AuthResponse.UserSummary(user.getId(), user.getFullName(), user.getEmail(), user.getRole(), user.getCreatedAt())
        );
    }
}
