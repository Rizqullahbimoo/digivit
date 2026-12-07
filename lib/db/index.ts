import "server-only";
import type { AdminSession } from "@/lib/auth";
import { postgresDatabase } from "./postgres";
import { withIdentity } from "./scope";
import type { Database, Q } from "./types";

export type { Database, Q } from "./types";

/**
 * Saklar data Tahap 6: pesanan, klien, acara, tamu, check-in, undangan, dan antrian kirim
 * pindah ke Supabase SEKALIGUS saat DATA_STORE=supabase (keputusan founder 2026-12-07).
 * Sebelum itu data ini tetap DEMO di memori.
 */
export function supabaseStoreEnabled() {
  return process.env.DATA_STORE === "supabase";
}

let override: Database | null = null;
/** Hanya untuk tes: arahkan lapisan data ke PGlite. */
export function setDatabaseForTests(db: Database | null) {
  override = db;
}
/** Basis data aktif (Postgres Supabase, atau PGlite saat tes). */
export function currentDatabase(): Database {
  return override ?? postgresDatabase;
}

/** Transaksi sebagai admin yang login (RLS: hanya vendor-nya). */
export function asAdmin<T>(admin: AdminSession, fn: (q: Q) => Promise<T>) {
  return withIdentity(currentDatabase(), { role: "authenticated", sub: admin.id }, fn);
}

/** Transaksi sebagai klien (id pengguna Supabase Auth milik klien). */
export function asClientUser<T>(authUserId: string, fn: (q: Q) => Promise<T>) {
  return withIdentity(currentDatabase(), { role: "authenticated", sub: authUserId }, fn);
}

/** Transaksi service role: HANYA setelah akses diperiksa server (token, PIN, kode tamu, tanda tangan). */
export function asService<T>(fn: (q: Q) => Promise<T>) {
  return withIdentity(currentDatabase(), { role: "service_role" }, fn);
}
