package com.cloudvault.backend.file;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.*;

@Entity
@Table(name="files")
public class FileEntity {

    @Id
    private UUID id;

    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(name="original_name", nullable = false, length = 255)
    private String originalName;

    @Column(name = "content_type", length = 255)
    private String contentType;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Column(name = "storage_key", nullable = false, unique = true, length = 100)
    private String storageKey;

    @Column(name = "uploaded_at", nullable = false)
    private Instant uploadedAt;

    @Column(name = "folder_id")
    private UUID folderId;

    protected FileEntity(){
        // required by JPA
    }

    public FileEntity(
        UUID id,
        UUID ownerId,
        UUID folderId,
        String originalName,
        String contentType,
        long sizeBytes,
        String storageKey,
        Instant uploadedAt) {
            this.id = id;
            this.ownerId = ownerId;
            this.folderId = folderId;
            this.originalName = originalName;
            this.contentType = contentType;
            this.sizeBytes = sizeBytes;
            this.storageKey = storageKey;
            this.uploadedAt = uploadedAt;
        }

    public UUID getId() {
        return id;
    }

    public UUID getOwnerId() {
        return ownerId;
    }

    public String getOriginalName() {
        return originalName;
    }

    public String getContentType() {
        return contentType;
    }

    public long getSizeBytes() {
        return sizeBytes;
    }

    public String getStorageKey() {
        return storageKey;
    }

    public Instant getUploadedAt() {
        return uploadedAt;
    }

    public UUID getFolderId() {
        return folderId;
    }    

    public void setFolderId(UUID folderId) {
        this.folderId = folderId;
    }
}
