package com.cloudvault.backend.folder;

import java.util.UUID;

public record FolderRequest(
    String name,
    UUID parentId
) {}
