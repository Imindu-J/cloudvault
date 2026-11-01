import { useEffect, useRef, useState } from "react";
import type { User } from "../api/auth";
import {
  getFolderContents,
  createFolder,
  renameFolder,
  deleteFolder,
  moveFile,
  uploadFile,
  getDownloadUrl,
  type Folder,
  type DriveFile,
  type FolderContents,
} from "../api/drive";

type Props = {
  user: User;
  onLogout: () => Promise<void>;
};

export default function DrivePage({ user, onLogout }: Props) {
  const [path, setPath] = useState<Folder[]>([]);
  const [contents, setContents] = useState<FolderContents>({
    folders: [],
    files: [],
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [uploadProgress, setUploadProgress] =
    useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentFolder = path.at(-1) ?? null;
  const currentFolderId = currentFolder?.id ?? null;

  // Reload the contents when the folder or revision changes.
  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError("");

    getFolderContents(currentFolderId)
      .then((data) => {
        if (!cancelled) setContents(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentFolderId, revision]);

  function refresh() {
    setRevision((value) => value + 1);
  }

  function openFolder(folder: Folder) {
    setPath((previous) => [...previous, folder]);
  }

  function navigateTo(index: number) {
    setPath((previous) =>
      index < 0 ? [] : previous.slice(0, index + 1)
    );
  }

  async function performAction(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");

    try {
      await action();
      refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Operation failed"
      );
    } finally {
      setBusy(false);
    }
  }

  function handleCreateFolder() {
    const name = window.prompt("New folder name:");
    if (!name?.trim()) return;

    void performAction(() =>
      createFolder(name.trim(), currentFolderId)
    );
  }

  function handleRenameFolder(folder: Folder) {
    const name = window.prompt("Rename folder:", folder.name);
    if (!name?.trim() || name === folder.name) return;

    void performAction(() =>
      renameFolder(folder.id, name.trim())
    );
  }

  function handleDeleteFolder(folder: Folder) {
    if (!window.confirm(`Delete empty folder "${folder.name}"?`)) {
      return;
    }

    void performAction(() => deleteFolder(folder.id));
  }

  async function handleUpload(file: File) {
    setBusy(true);
    setError("");
    setUploadProgress(0);

    try {
      await uploadFile(file, currentFolderId, setUploadProgress);
      refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Upload failed"
      );
    } finally {
      setBusy(false);
      setUploadProgress(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleMoveFile(file: DriveFile) {
    const destination = window.prompt(
      "Destination folder UUID (leave blank for root):",
      ""
    );

    if (destination === null) return;

    void performAction(() =>
      moveFile(file.id, destination.trim() || null)
    );
  }

  return (
    <div className="drive-app">
      <header className="drive-header">
        <h1>☁ CloudVault</h1>

        <div className="account">
          <span>{user.email}</span>
          <button onClick={() => void onLogout()}>
            Sign out
          </button>
        </div>
      </header>

      <div className="drive-layout">
        <aside className="drive-sidebar">
          <h2>My Drive</h2>

          <button
            onClick={() => navigateTo(-1)}
            disabled={busy}
          >
            My Drive
          </button>

          <button
            onClick={handleCreateFolder}
            disabled={busy}
          >
            + New folder
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
          >
            ↑ Upload file
          </button>

          <input
            ref={fileInputRef}
            type="file"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleUpload(file);
            }}
          />
        </aside>

        <main className="drive-main">
          <nav className="breadcrumbs" aria-label="Folder path">
            <button onClick={() => navigateTo(-1)}>
              My Drive
            </button>

            {path.map((folder, index) => (
              <span key={folder.id}>
                <span className="separator"> / </span>
                <button onClick={() => navigateTo(index)}>
                  {folder.name}
                </button>
              </span>
            ))}
          </nav>

          <div className="drive-toolbar">
            <h2>{currentFolder?.name ?? "My Drive"}</h2>
            <button onClick={refresh}>Refresh</button>
          </div>

          {uploadProgress !== null && (
            <div className="upload-status">
              <span>Uploading: {uploadProgress}%</span>
              <progress value={uploadProgress} max={100} />
            </div>
          )}

          {error && <p className="error" role="alert">{error}</p>}

          {loading ? (
            <p>Loading files...</p>
          ) : (
            <div className="file-list">
              {contents.folders.map((folder) => (
                <div className="file-row" key={folder.id}>
                  <button
                    className="file-name"
                    onClick={() => openFolder(folder)}
                  >
                    📁 {folder.name}
                  </button>

                  <div className="file-actions">
                    <button
                      disabled={busy}
                      onClick={() => handleRenameFolder(folder)}
                    >
                      Rename
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => handleDeleteFolder(folder)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}

              {contents.files.map((file) => (
                <div className="file-row" key={file.id}>
                  <div className="file-details">
                    <span>📄 {file.originalName}</span>
                    <small>{formatFileSize(file.sizeBytes)}</small>
                  </div>

                  <div className="file-actions">
                    <a href={getDownloadUrl(file.id)}>
                      Download
                    </a>
                    <button
                      disabled={busy}
                      onClick={() => handleMoveFile(file)}
                    >
                      Move
                    </button>
                  </div>
                </div>
              ))}

              {contents.folders.length === 0 &&
                contents.files.length === 0 && (
                  <p className="empty-state">
                    This folder is empty. Upload a file or
                    create a new folder.
                  </p>
                )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
