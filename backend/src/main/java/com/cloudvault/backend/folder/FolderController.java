
package com.cloudvault.backend.folder;

import com.cloudvault.backend.file.FileMetadata;
import com.cloudvault.backend.file.FileService;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/folders")
public class FolderController {

    private final FolderService folderService;
    private final FileService fileService;

    public FolderController(
            FolderService folderService,
            FileService fileService) {
        this.folderService = folderService;
        this.fileService = fileService;
    }

    public record FolderContents(
        List<FolderEntity> folders,
        List<FileMetadata> files
    ) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FolderEntity create(@RequestBody FolderRequest request) {
        return folderService.create(
            request.name(), request.parentId());
    }

    @GetMapping("/root/contents")
    public FolderContents rootContents() {
        return contents(null);
    }

    @GetMapping("/{id}/contents")
    public FolderContents folderContents(@PathVariable UUID id) {
        return contents(id);
    }

    private FolderContents contents(UUID id) {
        return new FolderContents(
            folderService.getChildren(id),
            fileService.listFiles(id)
        );
    }

    @PatchMapping("/{id}/name")
    public FolderEntity rename(
            @PathVariable UUID id,
            @RequestBody FolderRequest request) {
        return folderService.rename(id, request.name());
    }

    @PatchMapping("/{id}/move")
    public FolderEntity move(
            @PathVariable UUID id,
            @RequestBody MoveRequest request) {
        return folderService.move(id, request.parentId());
    }

    @DeleteMapping("/{id}/delete")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        folderService.delete(id);
    }
}
