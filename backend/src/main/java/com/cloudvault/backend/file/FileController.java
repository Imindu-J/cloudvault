package com.cloudvault.backend.file;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.NoSuchFileException;
import java.util.UUID;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.cloudvault.backend.folder.MoveRequest;

@RestController
@RequestMapping("/api/files")
public class FileController {

    private final FileService fileService;

    public FileController(FileService fileService) {
        this.fileService = fileService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<FileMetadata> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam(required = false) UUID folderId
    ) throws IOException {

        // [TO DO: change folder parameter]
        FileMetadata metadata = fileService.upload(file, folderId);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(metadata);
    }

    @GetMapping("/{id}")
    public FileMetadata getMetadata(@PathVariable UUID id)
            throws IOException {
        try {
            return fileService.getMetadata(id);
        } catch (NoSuchFileException ex) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "File not found", ex);
        }
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable UUID id)
            throws IOException {

        try {
            FileMetadata metadata = fileService.getMetadata(id);
            Resource resource = fileService.download(id);

            String filename = metadata.originalName();

            var disposition =
                    org.springframework.http.ContentDisposition
                            .attachment()
                            .filename(filename, StandardCharsets.UTF_8)
                            .build();

            return ResponseEntity.ok()
                    .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        disposition.toString()
                    )
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .contentLength(metadata.sizeBytes())
                    .body(resource);

        } catch (NoSuchFileException ex) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "File not found", ex);
        }
    }
    
    @PatchMapping("/{id}/move")
    public FileMetadata move(
            @PathVariable UUID id,
            @RequestBody MoveRequest request
        ) throws IOException {
            return fileService.moveFile(id, request.parentId());
    }
}
