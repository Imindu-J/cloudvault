package com.cloudvault.backend.auth;

public record RegisterRequest(
    String email,
    String password
) {}
