package com.cloudvault.backend.storage;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;


@Service 
public class LocalStorageService implements StorageService {
    
    private final Path root;

    public LocalStorageService(
        @Value("${cloudvault.storage.location}") String location
    ) throws IOException {
        this.root = Path.of(location).toAbsolutePath().normalize();
        Files.createDirectories(root);
    }

    private Path resolve(String key) {
        UUID.fromString(key);

        Path file = root.resolve(key).normalize();

        if (!file.getParent().equals(root)) {
            throw new IllegalArgumentException("Invalid storage key.");
        }

        return file;
    }


    @Override
    public void store(String key, InputStream content)
            throws IOException {

        Path destination = resolve(key);
        boolean created = false;

        try {
            try (var output = Files.newOutputStream(
                    destination,
                    java.nio.file.StandardOpenOption.CREATE_NEW,
                    java.nio.file.StandardOpenOption.WRITE)) {
                created = true;
                content.transferTo(output);
            }
        } catch (IOException | RuntimeException ex) {
            if (created) {
                try {
                    Files.deleteIfExists(destination);
                } catch (IOException cleanupError) {
                    ex.addSuppressed(cleanupError);
                }
            }
            throw ex;
        }
    }


    @Override
    public Resource load(String key) throws IOException {
        Path file = resolve(key);

        if (!Files.isRegularFile(file)) {
            throw new java.nio.file.NoSuchFileException(key);
        }

        return new FileSystemResource(file);
    }

    @Override
    public void delete(String key) throws IOException {
        Files.deleteIfExists(resolve(key));
    }

}
