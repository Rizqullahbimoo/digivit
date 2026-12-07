import type { PGlite } from "@electric-sql/pglite";
import type { AdminSession } from "@/lib/auth";
import { setDatabaseForTests } from "@/lib/db";
import { db, type MockDb } from "@/lib/data/mock-db";
import { buildSeed } from "@/lib/data/seed";
import { TABLES } from "@/lib/data/tables";
import { runUnit } from "@/lib/data/unit";
import { createTestPostgres, pgliteDatabase } from "./harness";

/**
 * Postgres lokal (PGlite + semua migrasi) berisi seluruh data DEMO, untuk tes lapisan data
 * dalam mode Supabase. Id DEMO diganti UUID secara konsisten. Pemanggil wajib sudah
 * mengatur DATA_STORE=supabase (vi.stubEnv) sebelum memanggil.
 */

export const PERSISTED = TABLES.filter((t) => !t.noTable && !t.pendingStorage);

/** Id DEMO (mis. "order_0001") → UUID, konsisten di seluruh data (termasuk isi JSON). */
export function withUuids(src: MockDb): MockDb {
  const map = new Map<string, string>([[src.vendorId, crypto.randomUUID()]]);
  for (const [key, value] of Object.entries(src)) {
    if (!Array.isArray(value) || key === "processedNotifications") continue;
    if (key === "packages") for (const p of value as { id: string }[]) map.set(p.id, crypto.randomUUID());
    for (const item of value as { id?: unknown }[]) {
      if (typeof item?.id === "string" && /^[a-z][a-z0-9_-]*$/.test(item.id) && !map.has(item.id)) map.set(item.id, crypto.randomUUID());
    }
  }
  const walk = (v: unknown): unknown =>
    typeof v === "string" ? (map.get(v) ?? v) : Array.isArray(v) ? v.map(walk) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
  return walk(src) as MockDb;
}

export async function createSeededDatabase(): Promise<{ pg: PGlite; seed: MockDb; admin: AdminSession; otherAdmin: AdminSession }> {
  const pg = await createTestPostgres();
  setDatabaseForTests(pgliteDatabase(pg));
  const seed = withUuids(buildSeed(new Date()));

  const adminId = crypto.randomUUID();
  const otherAdminId = crypto.randomUUID();
  const otherVendor = crypto.randomUUID();
  const admin: AdminSession = { id: adminId, name: "Admin Uji", email: "admin@contoh.test", vendorId: seed.vendorId, role: "owner", demo: false };
  const otherAdmin: AdminSession = { id: otherAdminId, name: "Admin Lain", email: "lain@contoh.test", vendorId: otherVendor, role: "owner", demo: false };
  await pg.exec(`
    insert into vendors (id, name, created_at) values ('${seed.vendorId}', 'Digivit', now() - interval '1 day'), ('${otherVendor}', 'Vendor Lain', now());
    insert into vendor_settings (vendor_id, vendor_name) values ('${seed.vendorId}', 'Digivit'), ('${otherVendor}', 'Vendor Lain');
    insert into auth.users (id, email) values ('${adminId}', 'admin@contoh.test'), ('${otherAdminId}', 'lain@contoh.test');
    insert into admin_users (id, vendor_id, name, email) values ('${adminId}', '${seed.vendorId}', 'Admin Uji', 'admin@contoh.test'), ('${otherAdminId}', '${otherVendor}', 'Admin Lain', 'lain@contoh.test');
  `);
  await pg.query(
    `insert into packages (id, vendor_id, name, description, max_invites, features, price, is_active, is_recommended, sort_order)
     select id, vendor_id, name, description, max_invites, features, price, is_active, is_recommended, sort_order
     from jsonb_populate_recordset(null::packages, $1::jsonb)`,
    [JSON.stringify(seed.packages.map((p) => ({ id: p.id, vendor_id: p.vendorId, name: p.name, description: p.description, max_invites: p.maxInvites, features: p.features, price: p.price, is_active: p.isActive, is_recommended: p.isRecommended, sort_order: p.sortOrder })))],
  );
  // Seluruh data DEMO ditulis lewat penulis unit kerja itu sendiri (semua baris = sisipan baru).
  await runUnit({ kind: "service" }, () => {
    for (const spec of PERSISTED) (db()[spec.key] as unknown[]).push(...structuredClone(seed[spec.key] as unknown[]));
  });
  return { pg, seed, admin, otherAdmin };
}
