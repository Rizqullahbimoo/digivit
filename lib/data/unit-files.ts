import "server-only";
import { randomUUID } from "node:crypto";
import { extFor, fileStore, memoryFileStore, type FileBucket } from "@/lib/storage/files";
import type { MockDb } from "./mock-db";
import { unitStorage } from "./unit-context";

/**
 * File baru dari logika bisnis (sinkron) yang ikut nasib transaksi unit kerja:
 * - `stageFile` mengembalikan path Storage dan mencatat isinya;
 * - unit Supabase mengunggah file itu SEBELUM commit, dan menghapusnya lagi bila transaksi gagal
 *   atau diulang (tidak ada baris yang menunjuk file hilang, tidak ada file yatim);
 * - file yang barisnya terhapus/terganti dihapus dari Storage SETELAH commit berhasil.
 * Mode DEMO: file langsung disimpan di memori.
 */

export type StagedFile = { bucket: FileBucket; path: string; bytes: Uint8Array; mime: string };

const staged = new WeakMap<MockDb, StagedFile[]>();

/** Simpan file baru; kembalikan path untuk disimpan di baris data. `prefix` = pengelompokan (mis. id acara). */
export function stageFile(bucket: FileBucket, prefix: string, bytes: Uint8Array, mime: string): string {
  const path = `${prefix.replace(/[^A-Za-z0-9_-]/g, "") || "lain"}/${randomUUID()}.${extFor(mime)}`;
  const ws = unitStorage.getStore();
  if (!ws) {
    memoryFileStore.putSync(bucket, path, bytes);
    return path;
  }
  if (Object.isFrozen(ws)) throw new Error("File tidak boleh disimpan saat membaca data (readAs).");
  staged.set(ws, [...(staged.get(ws) ?? []), { bucket, path, bytes, mime }]);
  return path;
}

/** File yang dicatat unit ini (dipakai runUnit). */
export function takeStaged(ws: MockDb): StagedFile[] {
  const list = staged.get(ws) ?? [];
  staged.delete(ws);
  return list;
}

export type FileRef = { bucket: FileBucket; path: string };

/** Unggah semua file unit; bila satu gagal, yang sudah terunggah dihapus lagi. */
export async function uploadStaged(files: StagedFile[]): Promise<FileRef[]> {
  const done: FileRef[] = [];
  try {
    for (const f of files) {
      await fileStore().put(f.bucket, f.path, f.bytes, f.mime);
      done.push({ bucket: f.bucket, path: f.path });
    }
  } catch (e) {
    await removeFiles(done);
    throw e;
  }
  return done;
}

/** Hapus file (upaya terbaik: kegagalan dicatat, tidak membatalkan permintaan yang sudah tersimpan). */
export async function removeFiles(refs: FileRef[]) {
  const byBucket = new Map<FileBucket, string[]>();
  for (const r of refs) byBucket.set(r.bucket, [...(byBucket.get(r.bucket) ?? []), r.path]);
  for (const [bucket, paths] of byBucket) {
    try {
      await fileStore().remove(bucket, paths);
    } catch (e) {
      console.error("[storage] file tidak terhapus:", bucket, paths, e);
    }
  }
}
