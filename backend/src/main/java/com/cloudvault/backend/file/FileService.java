package com.cloudvault.backend.file;

import com.cloudvault.backend.folder.FolderRepository;
import com.cloudvault.backend.storage.StorageService;
import com.cloudvault.backend.user.CurrentUserService;

import java.io.IOException;
import java.nio.file.NoSuchFileException;
import java.time.Instant;
import java.util.UUID;

import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@Service
public class FileService {

    private final StorageService storageService;
    private final FileRepository fileRepository;
    private final FolderRepository folderRepository;
    private final CurrentUserService currentUser;


    public FileService(StorageService storageService, FileRepository fileRepository, FolderRepository folderRepository, CurrentUserService currentUser) {
        this.storageService = storageService;
        this.fileRepository = fileRepository;
        this.folderRepository = folderRepository;
        this.currentUser = currentUser;
    }

    public FileMetadata upload(MultipartFile file, UUID folderId) throws IOException {

        UUID ownerId = currentUser.id();
        if (folderId != null && !folderRepository.existsByIdAndOwnerId(folderId, ownerId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Folder not found");
        }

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
            ownerId,
            folderId,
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

        FileEntity entity = fileRepository.findByIdAndOwnerId(id, currentUser.id())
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

    @Transactional(readOnly = true)
    public List<FileMetadata> listFiles(UUID folderId) {
        if (folderId != null
                && !folderRepository.existsByIdAndOwnerId(folderId, currentUser.id())) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Folder not found");
        }

        return fileRepository.findByFolderIdAndOwnerId(folderId, currentUser.id())
                .stream()
                .map(this::toMetadata)
                .toList();
    }

    @Transactional
    public FileMetadata moveFile(UUID fileId, UUID folderId)
            throws IOException {

        if (folderId != null
                && !folderRepository.existsByIdAndOwnerId(folderId, currentUser.id())) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Destination folder not found");
        }

        FileEntity file = fileRepository.findByIdAndOwnerId(fileId, currentUser.id())
                .orElseThrow(() ->
                    new java.nio.file.NoSuchFileException(
                        fileId.toString()));

        file.setFolderId(folderId);

        return toMetadata(file);
    }

    @Transactional 
    public void delete(UUID fileId) throws IOException{

        FileEntity file = fileRepository.findByIdAndOwnerId(fileId, currentUser.id())
                    .orElseThrow(() -> new java.nio.file.NoSuchFileException(fileId.toString()));

        fileRepository.delete(file);
    }

}
