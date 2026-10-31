package com.cloudvault.backend.folder;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.cloudvault.backend.file.FileRepository;
import com.cloudvault.backend.user.CurrentUserService;

@Service
public class FolderService {

    private final FolderRepository repository;
    private final FileRepository fileRepository;
    private final CurrentUserService currentUser;

    public FolderService(FolderRepository repository, FileRepository fileRepository, CurrentUserService currentUser) {
        this.repository = repository;
        this.fileRepository = fileRepository;
        this.currentUser = currentUser;
    }

    private FolderEntity requireFolder(UUID id) {
        return repository.findByIdAndOwnerId(id, currentUser.id())
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Folder not found"));
    }

    private void validateName(String name) {
        if (name == null || name.isBlank()
                || name.length() > 255
                || name.contains("/")
                || name.contains("\\")
                || name.chars().anyMatch(
                    Character::isISOControl)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Invalid folder name");
        }
    }

    @Transactional
    public FolderEntity create(String name, UUID parentId) {
        validateName(name);

        if (parentId != null) {
            requireFolder(parentId);
        }

        return repository.save(
            new FolderEntity(name, parentId, currentUser.id())
        );
    }

    @Transactional(readOnly = true)
    public List<FolderEntity> getChildren(UUID parentId) {
        if (parentId != null) {
            requireFolder(parentId);
        }

        return repository.findByParentIdAndOwnerId(parentId, currentUser.id());
    }

    @Transactional
    public FolderEntity rename(UUID id, String name) {
        validateName(name);

        FolderEntity folder = requireFolder(id);
        folder.rename(name);

        return folder;
    }

    @Transactional
    public FolderEntity move(UUID id, UUID newParentId) {

        FolderEntity folder = requireFolder(id);

        if (id.equals(newParentId)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "A folder cannot contain itself");
        }

        // Walk upward from the destination.
        // If we encounter 'id', moving would create a cycle.
        UUID current = newParentId;

        while (current != null) {
            if (current.equals(id)) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot move folder into its descendant");
            }

            current = requireFolder(current).getParentId();
        }

        folder.moveTo(newParentId);
        return folder;
    }

    @Transactional
    public void delete(UUID id) {
        FolderEntity folder = requireFolder(id);

        if (repository.existsByParentIdAndOwnerId(id, currentUser.id()) || fileRepository.existsByFolderIdAndOwnerId(id, currentUser.id())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Folder contains subfolders");
        }

        repository.delete(folder);
    }
}
