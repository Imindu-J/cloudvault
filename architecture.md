# CloudVault architecture

CloudVault runs as a React browser app, a Spring Boot REST API, a PostgreSQL database, and a local filesystem directory for uploads. In development, the browser talks to Vite on port 5137. Vite forwards `/api` to Spring Boot at `127.0.0.1:8080`, so the browser can use same-origin requests and session cookies.

```mermaid
flowchart LR
    Browser["Browser · React"] -->|"Same-origin /api"| Vite["Vite development server"]
    Vite -->|"HTTP · 127.0.0.1:8080"| API["Spring Boot API"]
    API -->|"Accounts, folders, file metadata"| DB[("PostgreSQL")]
    API -->|"Upload and download bytes"| Disk[("Local upload directory")]
```

## Components

| Component | Responsibility |
| --- | --- |
| [Frontend](frontend/src) | Renders sign-in and the drive explorer. Tracks the current folder and breadcrumbs in React state, filters the visible listing in the browser, and reports upload progress. |
| [Backend](backend/src/main/java/com/cloudvault/backend) | Spring MVC controllers expose the API. Services enforce ownership and folder rules. Spring Data JPA repositories read and write PostgreSQL. |
| [Flyway migrations](backend/src/main/resources/db/migration) | Create the schema and apply changes at startup. Hibernate validates the resulting mappings. |
| [Storage service](backend/src/main/java/com/cloudvault/backend/storage) | Writes and reads upload content. The filesystem implementation stores blobs as UUID-named files beneath `cloudvault.storage.location`. |

## Data and ownership

- **Users** have a UUID, a unique normalized email address, and a BCrypt password hash.
- **Folders** have an owner and an optional parent folder. A folder with a null parent belongs directly to that owner's drive root. Moves check destination ownership and walk the ancestor chain to reject moves into the source folder or any of its descendants. Deletion requires the folder to contain zero files and zero subfolders.
- **Files** have an owner, an optional containing folder, and metadata including the original name, media type, byte size, upload time, and storage key. A null folder ID places the file in the owner's drive root. The storage key points to the on-disk blob and stays the same when a file moves.
- Service queries scope records to the signed-in owner. PostgreSQL also uses composite foreign keys to ensure that a folder and its parent share an owner and that a file and its containing folder share an owner.
- Migration `V3` assigns files and folders created before ownership to a disabled legacy account. Those records stay outside the drive of every newly registered user.

The browser builds the storage total and folder destinations by traversing folder listings and summing file sizes. The 5 GB meter is a display threshold. Quick access cards are stored in browser local storage by user ID, so they are specific to the browser profile and site origin.

## Request flows

### Authentication

1. The browser requests `GET /api/auth/csrf` and sends the returned token in the named header on state-changing requests. The session cookie must accompany requests that use that token.
2. Registration validates the email and password and stores a BCrypt hash. Sign-in sends URL-encoded `username` and `password` fields to Spring Security.
3. On successful sign-in, the server authenticates the session. The frontend calls `GET /api/users/me` to load the active account and uses the session for subsequent drive requests. The local configuration sets an HTTP-only, SameSite=Lax session cookie and a 30-minute idle timeout.

### Upload and download

1. Upload checks the destination and filename, rejects empty files, and writes the bytes under a generated storage key. The configured limits are 20 MB per file and 21 MB per multipart request.
2. The API saves the metadata in PostgreSQL and returns it to the caller. A failed metadata save triggers a best-effort attempt to remove the blob. The database and filesystem have separate write lifecycles, so interrupted uploads can leave orphaned blobs.
3. Download looks up the file by its ID and the current owner, reads the blob using its storage key, and sends it as an attachment under the original filename.

## API routes

| Method and path | Purpose |
| --- | --- |
| `GET /api/health` | Returns a public backend liveness response. |
| `GET /api/auth/csrf` | Returns the CSRF token and header name. |
| `POST /api/auth/register` | Registers an account from JSON with `email` and `password`. |
| `POST /api/auth/login` | Signs in using form fields `username` and `password`. |
| `POST /api/auth/logout` | Ends the session. |
| `GET /api/users/me` | Returns the signed-in user's ID and email. |
| `GET /api/folders/root/contents` | Lists the caller's root folders and files. |
| `GET /api/folders/{id}/contents` | Lists a folder's direct child folders and files. |
| `POST /api/folders` | Creates a folder using `name` and an optional `parentId`. |
| `PATCH /api/folders/{id}/name` | Renames a folder using `name`. |
| `PATCH /api/folders/{id}/move` | Moves a folder using `parentId`. Send null to move it to the root. |
| `DELETE /api/folders/{id}/delete` | Deletes an empty folder. |
| `POST /api/files` | Uploads one multipart `file` with an optional `folderId`. |
| `GET /api/files/{id}` | Returns file metadata. |
| `GET /api/files/{id}/download` | Downloads the file as an attachment. |
| `PATCH /api/files/{id}/move` | Moves a file using `parentId`. Send null to move it to the root. |

To empty a folder for deletion, move its files and subfolders elsewhere first. For recovery and troubleshooting, see the [runbook](runbook.md).
