import "server-only";
import type { AdminSession } from "@/lib/auth";
import { currentDatabase, supabaseStoreEnabled, type Q } from "@/lib/db";
import { withIdentity, type DbIdentity } from "@/lib/db/scope";
import type { MockDb } from "./mock-db";
import { TABLES, fromRow, rowKey, toRow, type Row, type TableSpec } from "./tables";
import { unitStorage } from "./unit-context";
import { packageFromRow, settingsFromRow, type PackageRow, type VendorSettingsRow } from "./vendor-rows";

/**
 * Unit kerja Supabase (Tahap 6 bagian 2b).
 *
 * Satu permintaan = satu transaksi Postgres (repeatable read) dengan identitas yang benar
 * (admin → RLS vendor-nya; service role HANYA setelah server memeriksa akses). Data dimuat ke
 * bentuk yang sama dengan basis data DEMO, logika bisnis yang sama dijalankan TANPA diubah,
 * lalu hanya baris yang berubah ditulis balik. Bila baris yang sama diubah permintaan lain
 * secara bersamaan, Postgres membatalkan transaksi dan unit diulang dari awal (maks. 3 kali).
 * Aturan database (RLS, check-in unik, nomor unik, relasi) tetap menjadi pengaman terakhir.
 *
 * Mode DEMO (DATA_STORE bukan "supabase"): fungsi langsung dijalankan pada data di memori.
 */

export type UnitIdentity = { kind: "admin"; admin: AdminSession } | { kind: "service" };

const MAX_ATTEMPTS = 3;
/** serialization_failure, deadlock_detected, unique_violation (mis. nomor pesanan bersamaan). */
const RETRYABLE = new Set(["40001", "40P01", "23505"]);

class ConcurrentChangeError extends Error {
  code = "40001";
}

export function isRetryable(e: unknown) {
  const code = (e as { code?: unknown } | null)?.code;
  return typeof code === "string" && RETRYABLE.has(code);
}

/** Jalankan `fn` atas data Supabase (atau DEMO). Unit bersarang memakai unit yang sedang berjalan. */
export async function runUnit<T>(who: UnitIdentity, fn: () => T | Promise<T>): Promise<T> {
  if (!supabaseStoreEnabled() || unitStorage.getStore()) return fn();
  const identity: DbIdentity = who.kind === "admin" ? { role: "authenticated", sub: who.admin.id } : { role: "service_role" };

  for (let attempt = 1; ; attempt++) {
    try {
      return await withIdentity(
        currentDatabase(),
        identity,
        async (q) => {
          await q.query("set constraints all deferred");
          await q.query("set local timezone = 'UTC'");
          const vendorId = who.kind === "admin" ? who.admin.vendorId : await firstVendorId(q);
          const ws = await loadWorkingSet(q, vendorId);
          const before = snapshot(ws, vendorId);
          const result = await unitStorage.run(ws, fn);
          await writeChanges(q, before, ws, vendorId);
          return result;
        },
        { isolation: "repeatable read" },
      );
    } catch (e) {
      if (attempt >= MAX_ATTEMPTS || !isRetryable(e)) throw e;
      await new Promise((r) => setTimeout(r, 15 * attempt + Math.random() * 40));
    }
  }
}

/* ------------------------------ Muat ------------------------------ */

const LOADED = TABLES.filter((t) => !t.noTable && !t.pendingStorage);

const LOAD_SQL = `select jsonb_build_object(
  ${LOADED.map((t) => `'${t.key}', (select coalesce(jsonb_agg(to_jsonb(x) - 'ord' order by x.ord), '[]'::jsonb) from public.${t.table} x)`).join(",\n  ")},
  'packages', (select coalesce(jsonb_agg(to_jsonb(x) order by x.sort_order, x.name), '[]'::jsonb) from public.packages x where x.vendor_id = $1::uuid),
  'settings', (select to_jsonb(x) from public.vendor_settings x where x.vendor_id = $1::uuid),
  'seqOrder', (select coalesce(max(substring(order_number from '([0-9]+)$')::bigint), 0) from public.orders),
  'seqInvoice', (select coalesce(max(substring(invoice_number from '([0-9]+)$')::bigint), 0) from public.invoices)
) as ws`;

async function firstVendorId(q: Q) {
  // Digivit = satu vendor (baris vendor pertama), sama dengan getPublicVendorSettings.
  const [v] = await q.query<{ id: string }>("select id from public.vendors order by created_at limit 1");
  if (!v) throw new Error("Belum ada vendor (jalankan supabase/admin-pertama.sql).");
  return v.id;
}

async function loadWorkingSet(q: Q, vendorId: string): Promise<MockDb> {
  const [{ ws: raw }] = await q.query<{ ws: Record<string, unknown> }>(LOAD_SQL, [vendorId]);
  if (!raw.settings) throw new Error("Pengaturan vendor belum dibuat (jalankan supabase/admin-pertama.sql).");
  const ws: Record<string, unknown> = {
    vendorId,
    settings: settingsFromRow(raw.settings as VendorSettingsRow),
    packages: (raw.packages as PackageRow[]).map(packageFromRow),
    seq: { order: Number(raw.seqOrder), invoice: Number(raw.seqInvoice) },
  };
  for (const spec of TABLES) {
    ws[spec.key] = LOADED.includes(spec) ? (raw[spec.key] as Row[]).map((r) => fromRow(spec, r)) : [];
  }
  return ws as MockDb;
}

/* ------------------------------ Tulis ------------------------------ */

type Snapshot = Map<string, Map<string, Row>>;

function rowsOf(spec: TableSpec, ws: MockDb, vendorId: string) {
  const out = new Map<string, Row>();
  for (const item of ws[spec.key] as unknown[]) {
    const row = toRow(spec, item, vendorId);
    out.set(spec.noTable ? String(out.size) : rowKey(spec, row), row);
  }
  return out;
}

function snapshot(ws: MockDb, vendorId: string): Snapshot {
  return new Map(TABLES.map((spec) => [spec.key, rowsOf(spec, ws, vendorId)]));
}

const SAFE_IDENT = /^[a-z][a-z0-9_]*$/;
function ident(name: string) {
  if (!SAFE_IDENT.test(name)) throw new Error(`Nama kolom tidak valid: ${name}`);
  return `"${name}"`;
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

type Plan = { spec: TableSpec; inserts: Row[]; updates: { row: Row; cols: string[] }[]; deletes: Row[] };

export function planChanges(before: Snapshot, ws: MockDb, vendorId: string): Plan[] {
  return TABLES.map((spec) => {
    const old = before.get(spec.key)!;
    const now = rowsOf(spec, ws, vendorId);
    const plan: Plan = { spec, inserts: [], updates: [], deletes: [] };
    for (const [k, row] of now) {
      const prev = old.get(k);
      if (!prev) plan.inserts.push(row);
      else {
        const cols = [...new Set([...Object.keys(row), ...Object.keys(prev)])].filter((c) => !same(row[c], prev[c]));
        if (cols.length) plan.updates.push({ row: Object.fromEntries([...spec.pk, ...cols].map((c) => [c, row[c] ?? null])), cols });
      }
    }
    for (const [k, row] of old) if (!now.has(k)) plan.deletes.push(row);
    const changed = plan.inserts.length + plan.updates.length + plan.deletes.length;
    if (changed && (spec.noTable || spec.pendingStorage)) {
      throw new Error(`Data "${spec.key}" belum bisa disimpan di Supabase (file/akun dipindah di bagian berikutnya).`);
    }
    if (spec.insertOnly && (plan.updates.length || plan.deletes.length)) throw new Error(`Data "${spec.key}" hanya boleh ditambah.`);
    return plan;
  });
}

function groupBy<T>(items: T[], key: (x: T) => string) {
  const m = new Map<string, T[]>();
  for (const x of items) m.set(key(x), [...(m.get(key(x)) ?? []), x]);
  return [...m.values()];
}

async function writeChanges(q: Q, before: Snapshot, ws: MockDb, vendorId: string) {
  const plans = planChanges(before, ws, vendorId);

  for (const { spec, inserts } of plans) {
    for (const rows of groupBy(inserts, (r) => Object.keys(r).sort().join(","))) {
      const cols = Object.keys(rows[0]).map(ident).join(", ");
      await q.query(`insert into public.${spec.table} (${cols}) select ${cols} from jsonb_populate_recordset(null::public.${spec.table}, $1::jsonb)`, [JSON.stringify(rows)]);
    }
  }

  for (const { spec, updates } of plans) {
    for (const group of groupBy(updates, (u) => u.cols.sort().join(","))) {
      const set = group[0].cols.map((c) => `${ident(c)} = s.${ident(c)}`).join(", ");
      const match = spec.pk.map((c) => `t.${ident(c)} = s.${ident(c)}`).join(" and ");
      const done = await q.query(
        `update public.${spec.table} as t set ${set} from jsonb_populate_recordset(null::public.${spec.table}, $1::jsonb) as s where ${match} returning 1`,
        [JSON.stringify(group.map((u) => u.row))],
      );
      // Baris hilang (dihapus permintaan lain): ulangi unit dengan data terbaru.
      if (done.length !== group.length) throw new ConcurrentChangeError(`Baris ${spec.table} berubah bersamaan.`);
    }
  }

  for (const { spec, deletes } of [...plans].reverse()) {
    if (!deletes.length) continue;
    const pkRows = deletes.map((r) => Object.fromEntries(spec.pk.map((c) => [c, r[c]])));
    const match = spec.pk.map((c) => `t.${ident(c)} = s.${ident(c)}`).join(" and ");
    await q.query(`delete from public.${spec.table} as t using jsonb_populate_recordset(null::public.${spec.table}, $1::jsonb) as s where ${match}`, [JSON.stringify(pkRows)]);
  }
}
