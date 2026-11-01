import { useDialogDismiss } from "../hooks/useDialogDismiss";
import { useEffect, useRef, useState } from "react";
import type { Folder, IndexedFolder } from "../api/drive";

type Props = {
  folder: Folder;
  destinations: IndexedFolder[];
  destinationsLoading: boolean;
  busy: boolean;
  pinned: boolean;
  onPin: () => void;
  onOpen: () => void;
  onRename: () => void;
  onDelete: () => void;
  onMove: (parentId: string | null) => Promise<void>;
};

export default function FolderRow({ folder, destinations, destinationsLoading, busy, pinned, onPin, onOpen, onRename, onDelete, onMove }: Props) {
  const menu = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const dismissDialog = useDialogDismiss();
  const [destination, setDestination] = useState("");
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (menu.current && !menu.current.contains(event.target as Node)) menu.current.open = false;
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && menu.current?.open) {
        menu.current.open = false;
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  function closeMenu() { if (menu.current) menu.current.open = false; }
  const eligible = destinations.filter((entry) =>
    !entry.path.some((ancestor) => ancestor.id === folder.id) && entry.folder.id !== folder.parentId
  );

  return <div className="file-row folder-row">
    <button className="file-name folder-row-open" onClick={() => { closeMenu(); onOpen(); }} disabled={moving}>
      <span className="item-icon folder-icon" aria-hidden="true" /><span>{folder.name}</span>
    </button>
    <details className="folder-menu" ref={menu}>
      <summary ref={trigger} aria-label={`Actions for ${folder.name}`}>•••</summary>
      <div className="folder-menu-panel">
        <button disabled={busy || moving || pinned} onClick={() => { closeMenu(); onPin(); }}>{pinned ? "Pinned to quick access" : "Pin to quick access"}</button>
        <button disabled={busy || moving} onClick={() => { closeMenu(); onRename(); }}>Rename</button>
        <button disabled={busy || moving || destinationsLoading} onClick={() => { closeMenu(); setError(""); setDestination(eligible[0]?.folder.id ?? ""); dialog.current?.showModal(); }}>Move to…</button>
        <button className="destructive-action" disabled={busy || moving} onClick={() => { closeMenu(); onDelete(); }}>Delete</button>
      </div>
    </details>
    <dialog {...dismissDialog} ref={dialog} className="folder-card-dialog" onCancel={(event) => { if (moving) event.preventDefault(); }}>
      <form onSubmit={(event) => {
        event.preventDefault();
        setMoving(true);
        setError("");
        void onMove(destination || null).then(() => dialog.current?.close()).catch((err: unknown) => {
          setError(err instanceof Error ? err.message : "Could not move folder.");
        }).finally(() => setMoving(false));
      }}>
        <h2>Move “{folder.name}”</h2>
        <label htmlFor={`destination-${folder.id}`}>Destination folder</label>
        <select id={`destination-${folder.id}`} value={destination} onChange={(event) => setDestination(event.target.value)} disabled={moving}>
          <option value="" disabled={folder.parentId === null}>My Drive (root)</option>
          {eligible.map((entry) => <option key={entry.folder.id} value={entry.folder.id}>{entry.path.map((ancestor) => ancestor.name).join(" / ")}</option>)}
        </select>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="dialog-actions"><button type="button" disabled={moving} onClick={() => dialog.current?.close()}>Cancel</button><button className="primary-button" disabled={moving || (destination === "" && folder.parentId === null)}>{moving ? "Moving…" : "Move folder"}</button></div>
      </form>
    </dialog>
  </div>;
}
