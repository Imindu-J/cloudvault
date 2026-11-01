import { useEffect, useState } from "react";

export const folderIcons = ["folder", "document", "video", "picture", "project"] as const;
export type FolderIcon = typeof folderIcons[number];
export type FolderShortcut = { folderId: string; icon: FolderIcon };

export function useQuickFolders(userId: string) {
  const storageKey = `cloudvault:quick-folders:${userId}`;
  const [shortcuts, setShortcuts] = useState<FolderShortcut[]>(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
      return Array.isArray(value) ? value.filter((item): item is FolderShortcut =>
        item && typeof item.folderId === "string" && folderIcons.includes(item.icon)
      ) : [];
    } catch { return []; }
  });

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(shortcuts)); }
    catch { /* Keep shortcuts available for this session if storage is unavailable. */ }
  }, [shortcuts, storageKey]);

  return [shortcuts, setShortcuts] as const;
}
