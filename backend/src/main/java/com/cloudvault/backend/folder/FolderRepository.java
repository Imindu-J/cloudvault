package com.cloudvault.backend.folder;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FolderRepository
        extends JpaRepository<FolderEntity, UUID> {
    Optional<FolderEntity> findByIdAndOwnerId(
        UUID id, UUID ownerId);

    boolean existsByIdAndOwnerId(
        UUID id, UUID ownerId);

    List<FolderEntity> findByParentIdAndOwnerId(
        UUID parentId, UUID ownerId);

    boolean existsByParentIdAndOwnerId(
        UUID parentId, UUID ownerId);
}
