CREATE TABLE folders (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    parent_id UUID,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,

    CONSTRAINT fk_folder_parent
        FOREIGN KEY (parent_id) REFERENCES folders(id),

    CONSTRAINT chk_folder_not_self
        CHECK (id <> parent_id)
);

CREATE INDEX idx_folders_parent_id ON folders(parent_id);

ALTER TABLE files
ADD COLUMN folder_id UUID;

ALTER TABLE files
ADD CONSTRAINT fk_file_folder
FOREIGN KEY (folder_id) REFERENCES folders(id);

CREATE INDEX idx_files_folder_id ON files(folder_id);
