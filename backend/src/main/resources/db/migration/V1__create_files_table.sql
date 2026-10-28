CREATE TABLE files (
    id UUID PRIMARY KEY,
    original_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(255),
    size_bytes BIGINT NOT NULL,
    storage_key VARCHAR(100) NOT NULL,
    uploaded_at TIMESTAMPTZ NOT NULL,

    CONSTRAINT file_size_nonnegative CHECK (size_bytes>=0)
);
