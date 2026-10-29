package com.cloudvault.backend.folder;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FolderRepository
        extends JpaRepository<FolderEntity, UUID> {

    List<FolderEntity> findByParentId(UUID parentId);

    boolean existsByParentId(UUID parentId);
}
