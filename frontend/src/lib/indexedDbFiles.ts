"use client";

export interface StoredOriginalFile {
  fileKey: string;
  fileName: string;
  mimeType: string;
  size: number;
  blob: Blob;
  savedAt: string;
}

interface StoredIdbRecord {
  fileKey: string;
  fileName: string;
  mimeType: string;
  size: number;
  buffer?: ArrayBuffer;
  blob?: Blob;
  savedAt: string;
}

const DB_NAME = "tnhoa_original_files_db";
const DB_VERSION = 1;
const STORE_NAME = "documents";

// In-memory backup for environments where IndexedDB might be unavailable
const memoryBlobMap = new Map<string, StoredOriginalFile>();

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB is unavailable"));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "fileKey" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to open IndexedDB"));
  });
}

/**
 * Persists an uploaded original File/Blob verbatim as an ArrayBuffer in
 * browser IndexedDB so original PDFs and images remain readable across reloads and tabs.
 */
export async function saveOriginalFileToIdb(
  fileKey: string,
  file: Blob,
  fileName: string,
  mimeType: string
): Promise<void> {
  const safeMime = mimeType || file.type || "application/octet-stream";
  const buffer = await file.arrayBuffer();
  const normalizedBlob = new Blob([buffer], { type: safeMime });
  const savedAt = new Date().toISOString();

  const memoryRecord: StoredOriginalFile = {
    fileKey,
    fileName,
    mimeType: safeMime,
    size: normalizedBlob.size,
    blob: normalizedBlob,
    savedAt,
  };
  memoryBlobMap.set(fileKey, memoryRecord);

  const idbRecord: StoredIdbRecord = {
    fileKey,
    fileName,
    mimeType: safeMime,
    size: normalizedBlob.size,
    buffer,
    savedAt,
  };

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(idbRecord);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error("IndexedDB write error"));
      };
    });
  } catch {
    // Kept in memoryBlobMap for active session
  }
}

/**
 * Retrieves an original uploaded File/Blob by key from IndexedDB or memory.
 */
export async function getOriginalFileFromIdb(
  fileKey?: string
): Promise<StoredOriginalFile | null> {
  if (!fileKey) return null;
  const cached = memoryBlobMap.get(fileKey);
  if (cached) return cached;

  try {
    const db = await openDb();
    const raw = await new Promise<StoredIdbRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(fileKey);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as StoredIdbRecord | undefined) ?? null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error("IndexedDB read error"));
      };
    });

    if (!raw) return null;

    const mime = raw.mimeType || "application/octet-stream";
    const blob = raw.buffer
      ? new Blob([raw.buffer], { type: mime })
      : raw.blob
        ? raw.blob
        : null;

    if (!blob) return null;

    const resolved: StoredOriginalFile = {
      fileKey: raw.fileKey,
      fileName: raw.fileName,
      mimeType: mime,
      size: raw.size ?? blob.size,
      blob,
      savedAt: raw.savedAt,
    };
    memoryBlobMap.set(fileKey, resolved);
    return resolved;
  } catch {
    return null;
  }
}

/**
 * Resolves a Blob from a base64 Data URL when available (never creates fake files).
 */
export async function dataUrlToBlob(dataUrl: string): Promise<Blob | null> {
  if (!dataUrl.startsWith("data:")) return null;
  try {
    const res = await fetch(dataUrl);
    return await res.blob();
  } catch {
    return null;
  }
}
