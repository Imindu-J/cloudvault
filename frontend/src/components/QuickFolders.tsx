import { useDialogDismiss } from "../hooks/useDialogDismiss";
import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { IndexedFolder } from "../api/drive";

import { folderIcons as icons, type FolderIcon as Icon, type FolderShortcut } from "../hooks/useQuickFolders";

function FolderSymbol({ icon }: { icon: Icon }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {icon === "folder" && <path d="M3 7V5h7l2 2h9v13H3V7Zm0 3h18" />}
    {icon === "document" && <><path d="M5 3h9l5 5v13H5V3Zm9 0v6h5M8 13h8M8 17h6" /></>}
    {icon === "video" && <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="m10 8 6 4-6 4V8Z" /></>}
    {icon === "picture" && <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8" cy="8" r="1.5" /><path d="m3 17 6-6 4 4 3-3 5 5" /></>}
    {icon === "project" && <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V3h8v4M3 12h18M10 12v3h4v-3" /></>}
  </svg>;
}

export default function QuickFolders({ shortcuts, setShortcuts, folders, loading, onOpen, onCreate }: {
  shortcuts: FolderShortcut[];
  setShortcuts: Dispatch<SetStateAction<FolderShortcut[]>>;
  folders: IndexedFolder[];
  loading: boolean;
  onOpen: (path: IndexedFolder["path"]) => void;
  onCreate: (name: string) => Promise<IndexedFolder | null>;
}) {
  const [selected, setSelected] = useState("");
  const [newName, setNewName] = useState("");
  const [icon, setIcon] = useState<Icon>("folder");
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const dismissDialog = useDialogDismiss();

  function configure(folderId?: string) {
    setEditing(folderId ?? null);
    setSelected(folderId ?? folders.find((entry) => !shortcuts.some((s) => s.folderId === entry.folder.id))?.folder.id ?? "new");
    setIcon(shortcuts.find((s) => s.folderId === folderId)?.icon ?? "folder");
    setNewName("");
    setError("");
    dialog.current?.showModal();
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      let folderId = selected;
      if (selected === "new") {
        if (!newName.trim()) throw new Error("Enter a folder name.");
        const created = await onCreate(newName.trim());
        if (!created) throw new Error("Could not create the folder.");
        folderId = created.folder.id;
      }
      if (!folderId) throw new Error("Choose a folder.");
      setShortcuts((previous) => [...previous.filter((s) => s.folderId !== (editing ?? folderId)), { folderId, icon }]);
      dialog.current?.close();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save shortcut."); }
    finally { setSaving(false); }
  }

  const visible = shortcuts.flatMap((shortcut) => {
    const entry = folders.find((f) => f.folder.id === shortcut.folderId);
    return entry ? [{ ...shortcut, ...entry }] : [];
  });

  return <section className="quick-folders" aria-label="Quick access folders">
    <div className="section-heading"><h3>Quick access</h3><button disabled={loading} onClick={() => configure()}>+ Add folder card</button></div>
    {visible.length > 0 && <div className="folder-cards">{visible.map((entry) => <article className="folder-card" key={entry.folderId}>
      <button className="folder-card-open" onClick={() => onOpen(entry.path)}>
        <FolderSymbol icon={entry.icon} /><span className="folder-card-name">{entry.folder.name}</span>
        <span className="folder-card-count">{entry.itemCount} {entry.itemCount === 1 ? "ITEM" : "ITEMS"}</span>
      </button>
      <button className="folder-card-edit" aria-label={`Customize ${entry.folder.name} card`} onClick={() => configure(entry.folderId)}>•••</button>
    </article>)}</div>}
    <dialog {...dismissDialog} ref={dialog} className="folder-card-dialog" onCancel={(event) => { if (saving) event.preventDefault(); }}>
      <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
        <h2>{editing ? "Customize folder card" : "Add folder card"}</h2>
        {!editing && <><label htmlFor="card-folder">Folder</label><select id="card-folder" value={selected} onChange={(event) => setSelected(event.target.value)} disabled={saving}>
          <option value="new">Create a new folder</option>
          {folders.filter((f) => !shortcuts.some((s) => s.folderId === f.folder.id)).map((entry) => <option key={entry.folder.id} value={entry.folder.id}>{entry.path.map((f) => f.name).join(" / ")}</option>)}
        </select></>}
        {selected === "new" && <><label htmlFor="card-name">Folder name</label><input id="card-name" required value={newName} onChange={(event) => setNewName(event.target.value)} disabled={saving} autoComplete="off" /></>}
        <fieldset disabled={saving}><legend>Card icon</legend><div className="icon-options">{icons.map((choice) => <label key={choice} className={choice === icon ? "selected" : ""}>
          <input type="radio" name="card-icon" value={choice} checked={icon === choice} onChange={() => setIcon(choice)} /><FolderSymbol icon={choice} /><span>{choice}</span>
        </label>)}</div></fieldset>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="dialog-actions">{editing && <button type="button" disabled={saving} onClick={() => { setShortcuts((previous) => previous.filter((s) => s.folderId !== editing)); dialog.current?.close(); }}>Remove card</button>}<button type="button" disabled={saving} onClick={() => dialog.current?.close()}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? "Saving…" : "Save card"}</button></div>
      </form>
    </dialog>
  </section>;
}
