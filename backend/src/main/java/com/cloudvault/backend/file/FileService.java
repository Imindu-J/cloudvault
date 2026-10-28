package com.cloudvault.backend.file;

import com.cloudvault.backend.storage.StorageService;

import java.io.IOException;
import java.nio.file.NoSuchFileException;
import java.time.Instant;
import java.util.UUID;

import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileService {

    private final StorageService storageService;
    private final FileRepository fileRepository;


    public FileService(StorageService storageService, FileRepository fileRepository) {
        this.storageService = storageService;
        this.fileRepository = fileRepository;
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

        // Store actual file bytes
        try (var stream = file.getInputStream()) {
            storageService.store(storageKey, stream);
        }

        // Create persistent meta data
        FileEntity entity = new FileEntity(
            id,
            originalName,
            file.getContentType(),
            file.getSize(),
            storageKey,
            Instant.now()
        );

        // Save meta data to postgres
        try {
            FileEntity saved = fileRepository.saveAndFlush(entity);
            return toMetadata(saved);
        } catch (RuntimeException ex) {
            try {
                storageService.delete(storageKey);
            } catch (IOException cleanupError) {
            ex.addSuppressed(cleanupError);
            } 
            throw ex;
        }
    }

    public FileMetadata getMetadata(UUID id)
            throws NoSuchFileException {

        FileEntity entity = fileRepository.findById(id)
                .orElseThrow(
                    () -> new NoSuchFileException(id.toString())
                );

        return toMetadata(entity);
    }

    public Resource download(UUID id) throws IOException {
        FileMetadata metadata = getMetadata(id);
        return storageService.load(metadata.storageKey());
    }

    private FileMetadata toMetadata(FileEntity entity) {
        return new FileMetadata(
                entity.getId(),
                entity.getOriginalName(),
                entity.getContentType(),
                entity.getSizeBytes(),
                entity.getStorageKey(),
                entity.getUploadedAt()
        );
    }

}
