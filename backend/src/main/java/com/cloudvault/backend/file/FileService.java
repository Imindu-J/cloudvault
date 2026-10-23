package com.cloudvault.backend.file;

import com.cloudvault.backend.storage.StorageService;

import java.io.IOException;
import java.nio.file.NoSuchFileException;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileService {

    private final StorageService storageService;

    private final ConcurrentHashMap<UUID, FileMetadata> files =
            new ConcurrentHashMap<>();

    public FileService(StorageService storageService) {
        this.storageService = storageService;
    }

    public FileMetadata upload(MultipartFile file) throws IOException {

        if (file.isEmpty()) {
            throw new IllegalArgumentException("File cannot be empty");
        }

        String originalName = file.getOriginalFilename();

        if (originalName == null || originalName.isBlank()) {
            throw new IllegalArgumentException("Filename is required");
        }

        // Reject path separators and control characters.
        if (originalName.contains("/")
                || originalName.contains("\\")
                || originalName.chars().anyMatch(
                    c -> Character.isISOControl((char) c))) {
            throw new IllegalArgumentException("Invalid filename");
        }

        UUID id = UUID.randomUUID();
        String storageKey = UUID.randomUUID().toString();

        try (var stream = file.getInputStream()) {
            storageService.store(storageKey, stream);
        }

        FileMetadata metadata = new FileMetadata(
                id,
                originalName,
                file.getContentType(),
                file.getSize(),
                storageKey,
                Instant.now()
        );

        files.put(id, metadata);
        return metadata;
    }

    public FileMetadata getMetadata(UUID id)
            throws NoSuchFileException {

        FileMetadata metadata = files.get(id);

        if (metadata == null) {
            throw new NoSuchFileException(id.toString());
        }

        return metadata;
    }

    public Resource download(UUID id) throws IOException {
        FileMetadata metadata = getMetadata(id);
        return storageService.load(metadata.storageKey());
    }
}
