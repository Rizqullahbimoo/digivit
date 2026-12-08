import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { supabaseStoreEnabled } from "@/lib/db";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

/**
 * Penyimpanan file (Tahap 6): foto selfie walk-in, bukti bayar, foto undangan, musik latar.
 *
 * Saat DATA_STORE=supabase: bucket PRIVAT Supabase Storage, diakses HANYA dari server dengan
 * service role SETELAH hak akses diperiksa; browser menerima signed URL berumur pendek.
 * Mode DEMO: isi file di memori server (bersama data DEMO), dilayani langsung oleh route.
 */

export const FILE_BUCKETS = ["guest-photos", "payment-proofs", "order-photos", "invitation-music"] as const;
export type FileBucket = (typeof FILE_BUCKETS)[number];

export interface FileStore {
  /** true = file disimpan di Storage dan dilayani lewat signed URL. */
  readonly signed: boolean;
  put(bucket: FileBucket, path: string, bytes: Uint8Array, mime: string): Promise<void>;
  get(bucket: FileBucket, path: string): Promise<Uint8Array | null>;
  signedUrl(bucket: FileBucket, path: string, seconds: number): Promise<string | null>;
  remove(bucket: FileBucket, paths: string[]): Promise<void>;
}

/* ------------------------------ DEMO ------------------------------ */

/** Path file DEMO bawaan (`demo/<id>/<nama>.webp`) → gambar di public/demo/foto. */
export const DEMO_FILE_PREFIX = "demo/";

const g = globalThis as typeof globalThis & { __digivitDemoFiles?: Map<string, Uint8Array> };
const memory = () => (g.__digivitDemoFiles ??= new Map());
const key = (bucket: FileBucket, p: string) => `${bucket}/${p}`;

function demoAsset(p: string): Uint8Array | null {
  const name = path.basename(p);
  if (!/^[a-z0-9-]+\.webp$/.test(name)) return null;
  try {
    return new Uint8Array(readFileSync(path.join(process.cwd(), "public", "demo", "foto", name)));
  } catch {
    return null;
  }
}

/** DEMO: file di memori server. */
export const memoryFileStore: FileStore & { putSync(bucket: FileBucket, path: string, bytes: Uint8Array): void } = {
  signed: false,
  putSync(bucket, p, bytes) {
    memory().set(key(bucket, p), bytes);
  },
  async put(bucket, p, bytes) {
    memory().set(key(bucket, p), bytes);
  },
  async get(bucket, p) {
    return memory().get(key(bucket, p)) ?? (p.startsWith(DEMO_FILE_PREFIX) ? demoAsset(p) : null);
  },
  async signedUrl() {
    return null;
  },
  async remove(bucket, paths) {
    for (const p of paths) memory().delete(key(bucket, p));
  },
};

/* ---------------------------- Supabase ---------------------------- */

export const supabaseFileStore: FileStore = {
  signed: true,
  async put(bucket, p, bytes, mime) {
    const { error } = await createSupabaseServiceClient().storage.from(bucket).upload(p, bytes, { contentType: mime, upsert: false, cacheControl: "300" });
    if (error) throw new Error(`Gagal menyimpan file ke Storage (${bucket}): ${error.message}`);
  },
  async get(bucket, p) {
    const { data, error } = await createSupabaseServiceClient().storage.from(bucket).download(p);
    if (error || !data) return null;
    return new Uint8Array(await data.arrayBuffer());
  },
  async signedUrl(bucket, p, seconds) {
    const { data, error } = await createSupabaseServiceClient().storage.from(bucket).createSignedUrl(p, seconds);
    return error || !data ? null : data.signedUrl;
  },
  async remove(bucket, paths) {
    if (!paths.length) return;
    const { error } = await createSupabaseServiceClient().storage.from(bucket).remove(paths);
    if (error) throw new Error(`Gagal menghapus file Storage (${bucket}): ${error.message}`);
  },
};

let override: FileStore | null = null;
/** Hanya untuk tes. */
export function setFileStoreForTests(store: FileStore | null) {
  override = store;
}

/** Penyimpanan aktif: mengikuti saklar data (file dan barisnya selalu di tempat yang sama). */
export function fileStore(): FileStore {
  return override ?? (supabaseStoreEnabled() ? supabaseFileStore : memoryFileStore);
}

/* ---------------------------- Melayani ---------------------------- */

/** Umur signed URL (detik). Musik lebih lama karena diputar berulang selama undangan dibuka. */
export const SIGNED_URL_TTL = { image: 300, proof: 120, music: 900 } as const;

/**
 * Respons file untuk route yang SUDAH memeriksa hak akses: Storage → alihkan ke signed URL
 * berumur pendek (pengalihan tidak di-cache); DEMO → isi file langsung.
 */
export async function fileResponse(
  f: { bucket: FileBucket; path: string; mime: string },
  opts: { ttl: number; cache: string; noindex?: boolean },
): Promise<Response> {
  const store = fileStore();
  const extra: Record<string, string> = opts.noindex ? { "X-Robots-Tag": "noindex" } : {};
  if (store.signed) {
    const url = await store.signedUrl(f.bucket, f.path, opts.ttl);
    if (!url) return new Response(null, { status: 404 });
    return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", ...extra } });
  }
  const bytes = await store.get(f.bucket, f.path);
  if (!bytes) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: { "Content-Type": f.mime, "Cache-Control": opts.cache, "X-Content-Type-Options": "nosniff", ...extra },
  });
}

/** MIME dari ekstensi path (untuk file yang barisnya tidak menyimpan MIME, mis. selfie walk-in). */
export function mimeOf(p: string) {
  const ext = p.slice(p.lastIndexOf(".") + 1);
  return ({ jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as Record<string, string>)[ext] ?? "application/octet-stream";
}

/** Ekstensi file dari MIME (path Storage). */
export function extFor(mime: string) {
  const map: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/aac": "aac", "audio/ogg": "ogg" };
  return map[mime] ?? "bin";
}
