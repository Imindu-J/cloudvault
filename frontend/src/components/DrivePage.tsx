import { useQuickFolders } from "../hooks/useQuickFolders";
import { useEffect, useRef, useState } from "react";
import FolderActionDialog from "./FolderActionDialog";
import FolderRow from "./FolderRow";
import QuickFolders from "./QuickFolders";
import VaultMark from "./VaultMark";
import type { User } from "../api/auth";
import {
  getFolderContents,
  getDriveOverview,
  type IndexedFolder,
  createFolder,
  renameFolder,
  deleteFolder,
  moveFile,
  moveFolder,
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
  const [shortcuts, setShortcuts] = useQuickFolders(user.id);
  const [overview, setOverview] = useState<{ usedBytes: number; folders: IndexedFolder[] } | null>(null);
  const [overviewError, setOverviewError] = useState(false);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [folderAction, setFolderAction] = useState<
    { mode: "create" } | { mode: "rename"; folder: Folder } | { mode: "delete"; folder: Folder } | { mode: "move-file"; file: DriveFile } | null
  >(null);
  const [search, setSearch] = useState("");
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

  const matchingFolders = contents.folders.filter((folder) =>
    folder.name.toLowerCase().includes(search.toLowerCase())
  );
  const matchingFiles = contents.files.filter((file) =>
    file.originalName.toLowerCase().includes(search.toLowerCase())
  );

  // Reload the contents when the folder or revision changes.
  useEffect(() => {
    let cancelled = false;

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

  useEffect(() => {
    const controller = new AbortController();
    getDriveOverview(controller.signal).then((data) => {
      if (!controller.signal.aborted) {
        setOverview(data);
        setOverviewError(false);
      }
    }).catch(() => {
      if (!controller.signal.aborted) setOverviewError(true);
    }).finally(() => {
      if (!controller.signal.aborted) setOverviewLoading(false);
    });
    return () => controller.abort();
  }, [revision]);

  function openShortcut(nextPath: Folder[]) {
    if (nextPath.at(-1)?.id === currentFolderId) return;
    setLoading(true);
    setError("");
    setSearch("");
    setPath(nextPath);
  }

  async function createCardFolder(name: string): Promise<IndexedFolder> {
    const folder = await createFolder(name, currentFolderId);
    const entry = { folder, path: [...path, folder], itemCount: 0 };
    setOverview((previous) => previous ? { ...previous, folders: [...previous.folders, entry] } : { usedBytes: 0, folders: [entry] });
    refresh();
    return entry;
  }

  function refresh() {
    setOverviewLoading(true);
    setLoading(true);
    setError("");
    setRevision((value) => value + 1);
  }

  function openFolder(folder: Folder) {
    setLoading(true);
    setError("");
    setSearch("");
    setPath((previous) => [...previous, folder]);
  }

  function navigateTo(index: number) {
    if (index === path.length - 1) return;
    setLoading(true);
    setError("");
    setSearch("");
    setPath((previous) =>
      index < 0 ? [] : previous.slice(0, index + 1)
    );
  }

  function handleCreateFolder() { setFolderAction({ mode: "create" }); }
  function handleRenameFolder(folder: Folder) { setFolderAction({ mode: "rename", folder }); }
  function handleDeleteFolder(folder: Folder) { setFolderAction({ mode: "delete", folder }); }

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

  function handleMoveFile(file: DriveFile) { setFolderAction({ mode: "move-file", file }); }

  return (
    <div className="drive-app">
      {folderAction && <FolderActionDialog
        mode={folderAction.mode}
        name={"folder" in folderAction ? folderAction.folder.name : "file" in folderAction ? folderAction.file.originalName : undefined}
        location={path.length ? `My Drive / ${path.map((folder) => folder.name).join(" / ")}` : "My Drive"}
        destinations={overview?.folders ?? []}
        onClose={() => setFolderAction(null)}
        onSubmit={async (value) => {
          if (folderAction.mode === "create") await createFolder(value, currentFolderId);
          else if (folderAction.mode === "rename") await renameFolder(folderAction.folder.id, value);
          else if (folderAction.mode === "delete") {
            try { await deleteFolder(folderAction.folder.id); }
            catch (err) {
              if (err instanceof Error && err.message.includes("409")) throw new Error("This folder contains files or folders. Empty it first.", { cause: err });
              throw err;
            }
          } else await moveFile(folderAction.file.id, value || null);
          refresh();
        }}
      />}
      <header className="drive-header">
        <h1 className="brand"><VaultMark />CloudVault</h1>

        <div className="account">
          <span>{user.email}</span>
          <button onClick={() => void onLogout()}>
            Sign out
          </button>
        </div>
      </header>

      <div className="drive-layout">
        <aside className="drive-sidebar">
          <h2 className="eyebrow">WORKSPACE</h2>

          <button
            className="nav-active"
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
            className="primary-button"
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
            <div><span className="eyebrow">FILE EXPLORER</span><h2>{currentFolder?.name ?? "My Drive"}</h2></div>
            <div className="explorer-tools">
              <label className="search-field"><span className="sr-only">Search files and folders in this folder</span><input type="search" placeholder="Search this folder…" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
              <button onClick={refresh}>Refresh</button>
            </div>
          </div>

          {currentFolderId === null && <QuickFolders key={user.id} shortcuts={shortcuts} setShortcuts={setShortcuts} folders={overview?.folders ?? []} loading={overviewLoading || overviewError} onOpen={openShortcut} onCreate={createCardFolder} />}

          {!loading && <div className="folder-summary"><span>{contents.folders.length} folders <span className="separator">/</span> {contents.files.length} files</span><span>{formatFileSize(contents.files.reduce((total, file) => total + file.sizeBytes, 0))} in this folder</span></div>}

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
              {matchingFolders.map((folder) => (
                <FolderRow
                  key={folder.id}
                  folder={folder}
                  pinned={shortcuts.some((shortcut) => shortcut.folderId === folder.id)}
                  onPin={() => setShortcuts((previous) => previous.some((shortcut) => shortcut.folderId === folder.id) ? previous : [...previous, { folderId: folder.id, icon: "folder" }])}
                  destinations={overview?.folders ?? []}
                  destinationsLoading={overviewLoading || overviewError}
                  busy={busy}
                  onOpen={() => openFolder(folder)}
                  onRename={() => handleRenameFolder(folder)}
                  onDelete={() => handleDeleteFolder(folder)}
                  onMove={async (parentId) => { await moveFolder(folder.id, parentId); refresh(); }}
                />
              ))}

              {matchingFiles.map((file) => (
                <div className="file-row" key={file.id}>
                  <div className="file-details">
                    <span className="file-title"><span className="item-icon document-icon" aria-hidden="true" />{file.originalName}</span>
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

              {matchingFolders.length === 0 &&
                matchingFiles.length === 0 && (
                  <p className="empty-state"><span className="empty-symbol" aria-hidden="true">＋</span>
                    {search ? "No files or folders match your search." : "This folder is empty. Upload a file or create a new folder."}
                  </p>
                )}
            </div>
          )}
          <footer className="storage-footer" aria-label="Total storage">
            <div className="storage-heading"><span>TOTAL STORED</span><span>{overviewError ? "Usage unavailable" : overviewLoading ? "Calculating…" : formatFileSize(overview?.usedBytes ?? 0)} <span className="storage-capacity">/ 5 GB</span></span></div>
            {overview && !overviewLoading && !overviewError ? <meter min={0} max={5_000_000_000} value={Math.min(overview.usedBytes, 5_000_000_000)} aria-label="Storage used out of 5 GB" /> : <div className="storage-track" />}
            {!overviewError && !overviewLoading && overview && overview.usedBytes > 5_000_000_000 && <p className="error">Storage exceeds 5 GB.</p>}
          </footer>
        </main>
      </div>
    </div>
  );
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(2)} GB`;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
