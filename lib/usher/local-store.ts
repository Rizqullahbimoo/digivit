"use client";

import type { SyncOp, UsherManifest } from "./protocol";

/**
 * Penyimpanan lokal perangkat usher (IndexedDB) — PRD 9.4.
 * - manifest: daftar tamu minimal (tanpa HP/email) per link usher.
 * - queue: antrean check-in/walk-in yang belum dikonfirmasi server.
 * - meta: waktu sinkron terakhir.
 * Data dihapus saat usher keluar (bila antrean kosong) atau lewat tombol "Hapus data perangkat".
 */

const DB_NAME = "digivit-usher";
const VERSION = 1;

export type QueuedOp = SyncOp & { token: string; queuedAt: string; attempts: number; lastError: string | null };
export type LocalMeta = { token: string; lastSyncAt: string | null; offlineReadyAt: string | null };

let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("manifest")) db.createObjectStore("manifest");
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "token" });
      if (!db.objectStoreNames.contains("queue")) {
        const q = db.createObjectStore("queue", { keyPath: "ref" });
        q.createIndex("token", "token");
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return open().then(
    (db) =>
      new Promise<T | undefined>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        let result: T | undefined;
        if (req) req.onsuccess = () => (result = req.result);
        t.oncomplete = () => resolve(result);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      }),
  );
}

export const localStore = {
  saveManifest: (token: string, m: UsherManifest) => tx("manifest", "readwrite", (s) => s.put(m, token)),
  loadManifest: (token: string) => tx<UsherManifest>("manifest", "readonly", (s) => s.get(token)),

  loadMeta: async (token: string): Promise<LocalMeta> =>
    (await tx<LocalMeta>("meta", "readonly", (s) => s.get(token))) ?? { token, lastSyncAt: null, offlineReadyAt: null },
  saveMeta: (m: LocalMeta) => tx("meta", "readwrite", (s) => s.put(m)),

  enqueue: (token: string, op: SyncOp) =>
    tx("queue", "readwrite", (s) => s.put({ ...op, token, queuedAt: new Date().toISOString(), attempts: 0, lastError: null } satisfies QueuedOp)),
  listQueue: async (token: string): Promise<QueuedOp[]> => {
    const all = (await tx<QueuedOp[]>("queue", "readonly", (s) => s.index("token").getAll(token))) ?? [];
    return all.sort((a, b) => a.queuedAt.localeCompare(b.queuedAt));
  },
  updateOps: (ops: QueuedOp[]) =>
    open().then(
      (db) =>
        new Promise<void>((resolve, reject) => {
          const t = db.transaction("queue", "readwrite");
          for (const op of ops) t.objectStore("queue").put(op);
          t.oncomplete = () => resolve();
          t.onerror = () => reject(t.error);
        }),
    ),
  removeOps: (refs: string[]) =>
    open().then(
      (db) =>
        new Promise<void>((resolve, reject) => {
          const t = db.transaction("queue", "readwrite");
          for (const r of refs) t.objectStore("queue").delete(r);
          t.oncomplete = () => resolve();
          t.onerror = () => reject(t.error);
        }),
    ),

  /** Hapus semua data acara ini dari perangkat. Antrean yang belum terkirim ikut terhapus — panggil hanya bila kosong atau sudah dikonfirmasi pengguna. */
  clearToken: async (token: string) => {
    const queued = await localStore.listQueue(token);
    await localStore.removeOps(queued.map((q) => q.ref));
    await tx("manifest", "readwrite", (s) => s.delete(token));
    await tx("meta", "readwrite", (s) => s.delete(token));
  },
};

/** ID acak tanpa crypto.randomUUID (tidak tersedia di konteks non-HTTPS). */
export function randomId() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

/** ID perangkat tetap per browser, dicatat di setiap check-in (PRD 9.4). */
export function deviceId() {
  const KEY = "dgv_device_id";
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = `dev-${randomId().slice(0, 12)}`;
    localStorage.setItem(KEY, id);
  }
  return id;
}
