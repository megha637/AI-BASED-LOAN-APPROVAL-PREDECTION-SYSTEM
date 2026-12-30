package com.loanprediction.dto;

import com.loanprediction.model.Role;
import java.time.Instant;

public record AuthResponse(
    String token,
    UserSummary user
) {
    public record UserSummary(Long id, String fullName, String email, Role role, Instant createdAt) {}
}
