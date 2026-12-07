import type { Database, Q } from "./types";

/**
 * Menjalankan transaksi dengan identitas tertentu agar RLS Supabase berlaku:
 * - "authenticated" + sub = id pengguna Supabase Auth (admin/klien) → auth.uid() terisi;
 * - "service_role" → melewati RLS; HANYA setelah server memeriksa akses sendiri
 *   (token/PIN usher, kode tamu, tanda tangan webhook).
 * `set local` hanya berlaku di dalam transaksi ini, aman untuk pooler mode transaksi.
 */
export type DbIdentity = { role: "authenticated"; sub: string } | { role: "service_role" };

export async function withIdentity<T>(db: Database, who: DbIdentity, fn: (q: Q) => Promise<T>): Promise<T> {
  return db.transaction(async (q) => {
    if (who.role === "authenticated") {
      const claims = JSON.stringify({ sub: who.sub, role: "authenticated" });
      await q.query("select set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)", [claims, who.sub]);
      await q.query("set local role authenticated");
    } else {
      await q.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ role: "service_role" })]);
      await q.query("set local role service_role");
    }
    return fn(q);
  });
}
