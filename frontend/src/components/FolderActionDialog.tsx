import { useDialogDismiss } from "../hooks/useDialogDismiss";
import { useEffect, useRef, useState } from "react";
import type { IndexedFolder } from "../api/drive";

type Props = {
  mode: "create" | "rename" | "delete" | "move-file";
  name?: string;
  location: string;
  destinations: IndexedFolder[];
  onSubmit: (value: string) => Promise<void>;
  onClose: () => void;
};

export default function FolderActionDialog({ mode, name = "", location, destinations, onSubmit, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const dismissDialog = useDialogDismiss();
  const [value, setValue] = useState(mode === "rename" ? name : "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const destructive = mode === "delete";
  const title = { create: "New folder", rename: "Rename folder", delete: "Delete folder?", "move-file": "Move file" }[mode];
  const submitLabel = { create: "Create folder", rename: "Save name", delete: "Delete folder", "move-file": "Move file" }[mode];

  useEffect(() => { dialog.current?.showModal(); }, []);

  return <dialog {...dismissDialog} ref={dialog} className={`folder-card-dialog action-dialog${destructive ? " action-dialog-danger" : ""}`} aria-labelledby="folder-action-title" onClose={onClose} onCancel={(event) => { if (saving) event.preventDefault(); }}>
    <form onSubmit={(event) => {
      event.preventDefault();
      if (saving) return;
      if ((mode === "create" || mode === "rename") && (value.includes("/") || value.includes("\\") || [...value].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127))) {
        setError("Use a name without slashes or control characters.");
        return;
      }
      setSaving(true);
      setError("");
      void onSubmit(value.trim()).then(onClose).catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Operation failed. Please try again.");
        setSaving(false);
      });
    }}>
      <div className="action-dialog-top"><span className="action-folder-symbol" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><path d="M6 16V10h14l5 6h17v23H6V16Z" stroke="currentColor" strokeWidth="1.5" /><path d="M6 21h36" stroke="currentColor" strokeWidth="1.5" />{destructive ? <path d="m20 26 8 8m0-8-8 8" stroke="currentColor" strokeWidth="1.5" /> : <path d="M24 26v8m-4-4h8" stroke="currentColor" strokeWidth="1.5" />}</svg></span><button type="button" className="dialog-close" aria-label="Close dialog" disabled={saving} onClick={onClose}>×</button></div>
      <h2 id="folder-action-title">{title}</h2>
      {destructive ? <><div className="delete-folder-name">{name}</div><p className="field-hint">Only empty folders can be deleted.</p></> : mode === "move-file" ? <><div className="delete-folder-name">{name}</div><label htmlFor="folder-action-destination">Destination</label><select id="folder-action-destination" value={value} disabled={saving} onChange={(event) => setValue(event.target.value)}><option value="">My Drive (root)</option>{destinations.map((entry) => <option key={entry.folder.id} value={entry.folder.id}>{entry.path.map((folder) => folder.name).join(" / ")}</option>)}</select></> : <><label htmlFor="folder-action-name">Folder name</label><input id="folder-action-name" value={value} onChange={(event) => setValue(event.target.value)} onFocus={(event) => { if (mode === "rename") event.target.select(); }} required maxLength={255} placeholder="Untitled folder" autoComplete="off" disabled={saving} autoFocus /><div className="dialog-location"><span aria-hidden="true">↳</span> {location}</div></>}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="dialog-actions"><button type="button" disabled={saving} onClick={onClose} autoFocus={destructive}>Cancel</button><button className={destructive ? "danger-button" : "primary-button"} disabled={saving || ((mode === "create" || mode === "rename") && !value.trim())}>{saving ? "Working…" : submitLabel}</button></div>
    </form>
  </dialog>;
}
