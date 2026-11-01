import { getCsrfToken } from "./auth";

export type Folder = {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DriveFile = {
  id: string;
  originalName: string;
  contentType: string | null;
  sizeBytes: number;
  uploadedAt: string;
};

export type FolderContents = {
  folders: Folder[];
  files: DriveFile[];
};

async function checkResponse(response: Response) {
  if (!response.ok) {
    throw new Error(
      `Request failed: ${response.status} ${response.statusText}`
    );
  }
}

export async function getFolderContents(
  folderId: string | null
): Promise<FolderContents> {
  const url = folderId
    ? `/api/folders/${encodeURIComponent(folderId)}/contents`
    : "/api/folders/root/contents";

  const response = await fetch(url, {
    credentials: "same-origin",
  });

  await checkResponse(response);
  return response.json();
}

export async function createFolder(
  name: string,
  parentId: string | null
): Promise<Folder> {
  const csrf = await getCsrfToken();

  const response = await fetch("/api/folders", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({ name, parentId }),
  });

  await checkResponse(response);
  return response.json();
}

export async function renameFolder(
  folderId: string,
  name: string
): Promise<Folder> {
  const csrf = await getCsrfToken();

  const response = await fetch(
    `/api/folders/${encodeURIComponent(folderId)}/name`,
    {
      method: "PATCH",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        [csrf.headerName]: csrf.token,
      },
      body: JSON.stringify({ name }),
    }
  );

  await checkResponse(response);
  return response.json();
}

export async function deleteFolder(
  folderId: string
): Promise<void> {
  const csrf = await getCsrfToken();

  const response = await fetch(
    `/api/folders/${encodeURIComponent(folderId)}`,
    {
      method: "DELETE",
      credentials: "same-origin",
      headers: {
        [csrf.headerName]: csrf.token,
      },
    }
  );

  await checkResponse(response);
}

export async function moveFile(
  fileId: string,
  targetFolderId: string | null
): Promise<void> {
  const csrf = await getCsrfToken();

  const response = await fetch(
    `/api/files/${encodeURIComponent(fileId)}/move`,
    {
      method: "PATCH",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        [csrf.headerName]: csrf.token,
      },
      body: JSON.stringify({ parentId: targetFolderId }),
    }
  );

  await checkResponse(response);
}

export function getDownloadUrl(fileId: string): string {
  return `/api/files/${encodeURIComponent(fileId)}/download`;
}


export async function uploadFile(
  file: File,
  folderId: string | null,
  onProgress: (percent: number) => void
): Promise<void> {
  const csrf = await getCsrfToken();

  const formData = new FormData();
  formData.append("file", file);

  const url = folderId
    ? `/api/files?folderId=${encodeURIComponent(folderId)}`
    : "/api/files";

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open("POST", url);
    xhr.withCredentials = true;

    xhr.setRequestHeader(csrf.headerName, csrf.token);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round(
          (event.loaded / event.total) * 100
        );
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Upload failed: HTTP ${xhr.status}`));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error during upload"));
    };

    xhr.onabort = () => {
      reject(new Error("Upload cancelled"));
    };

    xhr.send(formData);
  });
}
