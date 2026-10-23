package com.cloudvault.backend.storage;

import java.io.IOException;
import java.io.InputStream;
import org.springframework.core.io.Resource;


public interface StorageService {

    void store(String key, InputStream content) throws IOException;

    Resource load(String key) throws IOException;

    void delete(String key) throws IOException;
    
}
