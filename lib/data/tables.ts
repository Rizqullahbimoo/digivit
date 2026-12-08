import type { FileBucket } from "@/lib/storage/files";
import type { MockDb } from "./mock-db";

/**
 * Peta koleksi data domain (bentuk MockDb) ↔ tabel Postgres untuk unit kerja Supabase.
 * Nama kolom = nama field dalam snake_case, kecuali yang di-`rename`. Urutan daftar = urutan
 * tulis (induk sebelum anak), walau relasi dicek saat commit (migrasi 20261207000006).
 */

export type Row = Record<string, unknown>;

export type TableSpec = {
  key: CollectionKey;
  table: string;
  /** Kolom kunci baris (nama kolom). */
  pk: string[];
  /** field domain → kolom (selain konversi snake_case biasa). */
  rename?: Record<string, string>;
  /** Field domain yang tidak disimpan di tabel ini, dengan nilai saat dimuat. */
  omit?: Record<string, unknown>;
  /** Kolom tabel yang tidak ada di tipe domain (dibuang saat dimuat). */
  drop?: string[];
  /** Kolom vendor_id diisi dari konteks unit (tipe domain tidak menyimpannya). */
  vendorColumn?: boolean;
  /** Hanya boleh ditambah (audit). */
  insertOnly?: boolean;
  /** Kolom path file di bucket Storage: file baris yang dihapus/diganti ikut dihapus setelah commit. */
  file?: { column: string; bucket: FileBucket };
  /** Koleksi tanpa tabel (pindah ke Supabase Auth di bagian berikutnya). */
  noTable?: true;
};

type ArrayKeys<T> = { [K in keyof T]: T[K] extends unknown[] ? K : never }[keyof T];
export type CollectionKey = Exclude<ArrayKeys<MockDb>, "packages">;

export const TABLES: TableSpec[] = [
  { key: "clients", table: "clients", pk: ["id"], omit: { passwordHash: null }, drop: ["auth_user_id"] },
  { key: "orderDrafts", table: "order_drafts", pk: ["id"] },
  { key: "orders", table: "orders", pk: ["id"] },
  { key: "orderLogs", table: "order_status_logs", pk: ["id"] },
  { key: "orderPhotos", table: "order_photos", pk: ["id"], file: { column: "storage_path", bucket: "order-photos" } },
  { key: "payments", table: "payments", pk: ["id"] },
  { key: "paymentProofs", table: "payment_proofs", pk: ["id"], file: { column: "storage_path", bucket: "payment-proofs" } },
  { key: "gatewayTransactions", table: "gateway_transactions", pk: ["id"] },
  { key: "processedNotifications", table: "processed_notifications", pk: ["key"] },
  { key: "invoices", table: "invoices", pk: ["id"] },
  { key: "events", table: "events", pk: ["id"] },
  { key: "categories", table: "guest_categories", pk: ["id"] },
  { key: "guests", table: "guests", pk: ["id"], file: { column: "photo_path", bucket: "guest-photos" } },
  { key: "rsvps", table: "rsvps", pk: ["guest_id"] },
  { key: "ushers", table: "usher_access", pk: ["id"] },
  { key: "clientAccess", table: "client_access", pk: ["id"] },
  { key: "checkins", table: "checkins", pk: ["id"] },
  { key: "invitations", table: "invitations", pk: ["id"] },
  { key: "invitationMusic", table: "invitation_music", pk: ["id"], file: { column: "storage_path", bucket: "invitation-music" } },
  { key: "invitationOpens", table: "invitation_opens", pk: ["guest_id"] },
  { key: "messageTemplates", table: "message_templates", pk: ["id"], vendorColumn: true, drop: ["vendor_id"] },
  { key: "broadcasts", table: "broadcasts", pk: ["id"] },
  { key: "sendSessions", table: "send_sessions", pk: ["id"] },
  { key: "recipients", table: "broadcast_recipients", pk: ["id"] },
  { key: "sendLogs", table: "send_logs", pk: ["id"] },
  { key: "dailyUnlocks", table: "daily_limit_unlocks", pk: ["client_key", "date"], drop: ["id"] },
  { key: "audit", table: "audit_logs", pk: ["id"], vendorColumn: true, drop: ["vendor_id"], insertOnly: true },
  { key: "passwordResets", table: "", pk: [], noTable: true },
];

const snake = (k: string) => k.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
const camel = (c: string) => c.replace(/_([a-z0-9])/g, (_, m: string) => m.toUpperCase());

/** Waktu dari Postgres (zona UTC) → format ISO JavaScript yang dipakai domain. */
const PG_TIMESTAMP = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?\+00:00$/;

/** Objek domain → baris tabel. */
export function toRow(spec: TableSpec, item: unknown, vendorId: string): Row {
  if (spec.key === "processedNotifications") return { key: item as string };
  const row: Row = {};
  for (const [field, value] of Object.entries(item as Row)) {
    if (value === undefined || (spec.omit && field in spec.omit)) continue;
    row[spec.rename?.[field] ?? snake(field)] = value;
  }
  if (spec.vendorColumn) row.vendor_id = vendorId;
  return row;
}

/** Baris tabel (to_jsonb) → objek domain. */
export function fromRow(spec: TableSpec, row: Row): unknown {
  if (spec.key === "processedNotifications") return row.key;
  const inverse = Object.fromEntries(Object.entries(spec.rename ?? {}).map(([f, c]) => [c, f]));
  const item: Row = { ...(spec.omit ?? {}) };
  for (const [col, value] of Object.entries(row)) {
    if (col === "ord" || spec.drop?.includes(col)) continue;
    item[inverse[col] ?? camel(col)] = typeof value === "string" && PG_TIMESTAMP.test(value) ? new Date(value).toISOString() : value;
  }
  return item;
}

/** Kunci baris untuk pembanding (urutan kolom pk tetap). */
export function rowKey(spec: TableSpec, row: Row) {
  return JSON.stringify(spec.pk.map((c) => row[c]));
}
