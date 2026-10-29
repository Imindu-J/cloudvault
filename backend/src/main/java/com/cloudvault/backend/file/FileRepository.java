package com.cloudvault.backend.file;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface FileRepository extends JpaRepository<FileEntity, UUID> {
    List<FileEntity> findByFolderId(UUID folderId);

    boolean existsByFolderId(UUID folderId);
    
}
