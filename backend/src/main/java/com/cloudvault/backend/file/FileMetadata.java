package com.cloudvault.backend.file;

import java.time.Instant;
import java.util.UUID;

public record FileMetadata(
        UUID id,
        String originalName,
        String contentType,
        long sizeBytes,
        String storageKey,
        Instant uploadedAt
) {}
