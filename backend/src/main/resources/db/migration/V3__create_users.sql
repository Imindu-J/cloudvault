
-- 1. Create the users table

CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(320) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);

-- 2. Create a disabled legacy identity for existing data.
-- "!" is not a valid password hash for our future
-- password encoder, so this user cannot authenticate.

INSERT INTO users (id, email, password_hash, created_at)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'legacy-import@cloudvault.invalid',
    '!',
    NOW()
);

-- 3. Add ownership columns

ALTER TABLE folders
    ADD COLUMN owner_id UUID;

ALTER TABLE files
    ADD COLUMN owner_id UUID;

-- 4. Assign existing records to the legacy user

UPDATE folders
SET owner_id = '00000000-0000-0000-0000-000000000001';

UPDATE files
SET owner_id = '00000000-0000-0000-0000-000000000001';

-- 5. Require every file and folder to have an owner

ALTER TABLE folders
    ALTER COLUMN owner_id SET NOT NULL;

ALTER TABLE files
    ALTER COLUMN owner_id SET NOT NULL;

-- 6. Link owners to users

ALTER TABLE folders
    ADD CONSTRAINT fk_folders_owner
    FOREIGN KEY (owner_id) REFERENCES users(id);

ALTER TABLE files
    ADD CONSTRAINT fk_files_owner
    FOREIGN KEY (owner_id) REFERENCES users(id);

-- 7. Allow composite foreign keys to check ownership

ALTER TABLE folders
    ADD CONSTRAINT uq_folders_id_owner
    UNIQUE (id, owner_id);

-- 8. Ensure parent and child folders share the same owner

ALTER TABLE folders
    ADD CONSTRAINT fk_folders_parent_same_owner
    FOREIGN KEY (parent_id, owner_id)
    REFERENCES folders(id, owner_id);

-- 9. Ensure files and their containing folders
-- belong to the same user

ALTER TABLE files
    ADD CONSTRAINT fk_files_folder_same_owner
    FOREIGN KEY (folder_id, owner_id)
    REFERENCES folders(id, owner_id);

CREATE INDEX idx_files_owner_folder
    ON files(owner_id, folder_id);

CREATE INDEX idx_folders_owner_parent
    ON folders(owner_id, parent_id);
