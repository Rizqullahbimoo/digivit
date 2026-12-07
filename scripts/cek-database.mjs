// Cek koneksi DATABASE_URL ke Supabase (tanpa menampilkan rahasia).
// Jalankan: node --env-file=.env.local scripts/cek-database.mjs
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL belum diisi di .env.local.");
  process.exit(1);
}
let host = "?";
try {
  const u = new URL(url);
  host = `${u.hostname}:${u.port || "5432"}`;
} catch {
  console.error("DATABASE_URL bukan URL yang valid.");
  process.exit(1);
}
const sql = postgres(url, { prepare: false, max: 1, connect_timeout: 10 });
try {
  const [info] = await sql`select current_user as role, current_setting('server_version') as versi`;
  console.log(`Terhubung ke ${host} sebagai ${info.role} (Postgres ${info.versi}).`);
  const rls = await sql.begin(async (tx) => {
    await tx.unsafe("set local role authenticated");
    const [r] = await tx.unsafe("select current_user as role, (select count(*) from public.vendors)::int as vendor_terlihat");
    return r;
  });
  console.log(`Uji RLS: sebagai ${rls.role} tanpa login, vendor terlihat = ${rls.vendor_terlihat} (harus 0).`);
  const [{ n }] = await sql`select count(*)::int as n from public.vendors`;
  console.log(`Tabel public.vendors berisi ${n} baris. Koneksi siap dipakai.`);
} catch (e) {
  console.error("Gagal:", e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await sql.end();
}
