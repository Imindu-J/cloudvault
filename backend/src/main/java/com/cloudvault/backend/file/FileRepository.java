package com.cloudvault.backend.file;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface FileRepository extends JpaRepository<FileEntity, UUID> {

    Optional<FileEntity> findByIdAndOwnerId(
    UUID id, UUID ownerId);

    List<FileEntity> findByFolderIdAndOwnerId(
        UUID folderId, UUID ownerId);

    boolean existsByFolderIdAndOwnerId(
        UUID folderId, UUID ownerId);
    
}
