import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  BROADCAST_STATUS,
  CHECKIN_STATUS,
  DELIVERY_STATUS,
  DP_RESOLUTION,
  INVITATION_STATUS,
  ORDER_STATUSES,
  PAYMENT_STATUS,
  PAYMENT_TRANSACTION_STATUS,
  RSVP_STATUS,
  SEND_SESSION_STATUS,
} from "@/lib/status";
import { TEMPLATES } from "@/lib/domain/templates";

/**
 * Menjaga migrasi Supabase tetap sejalan dengan lib/status.ts (sumber tunggal status) dan
 * aturan CLAUDE.md (RLS di semua tabel, satu check-in valid, bucket privat, tanpa service role di SQL).
 */
const dir = join(process.cwd(), "supabase", "migrations");
const sql = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(join(dir, f), "utf8"))
  .join("\n");

/** Nilai di `check (<kolom> in (...))` pada tabel tertentu. */
function checkValues(table: string, column: string): string[] {
  const start = sql.indexOf(`create table public.${table} (`);
  expect(start, `tabel ${table}`).toBeGreaterThanOrEqual(0);
  const body = sql.slice(start, sql.indexOf("\n);", start));
  const m = body.match(new RegExp(`\\n\\s*${column} [^\\n]*?check \\(${column} in \\(([\\s\\S]*?)\\)\\)`));
  expect(m, `${table}.${column} punya check`).not.toBeNull();
  return [...m![1].matchAll(/'([^']+)'/g)].map((x) => x[1]).sort();
}

const keys = (o: object) => Object.keys(o).sort();

describe("migrasi Supabase", () => {
  it("status sama dengan lib/status.ts", () => {
    expect(checkValues("orders", "status")).toEqual([...ORDER_STATUSES].sort());
    expect(checkValues("orders", "payment_status")).toEqual(keys(PAYMENT_STATUS));
    expect(checkValues("orders", "dp_resolution")).toEqual(keys(DP_RESOLUTION));
    expect(checkValues("payments", "status")).toEqual(keys(PAYMENT_TRANSACTION_STATUS));
    expect(checkValues("invitations", "status")).toEqual(keys(INVITATION_STATUS));
    expect(checkValues("broadcasts", "status")).toEqual(keys(BROADCAST_STATUS));
    expect(checkValues("broadcast_recipients", "status")).toEqual(keys(DELIVERY_STATUS));
    expect(checkValues("send_sessions", "status")).toEqual(keys(SEND_SESSION_STATUS));
    expect(checkValues("rsvps", "status")).toEqual(keys(RSVP_STATUS));
    expect(checkValues("checkins", "status")).toEqual(keys(CHECKIN_STATUS));
    expect(checkValues("invitations", "template_id")).toEqual(TEMPLATES.map((t) => t.id).sort());
  });

  it("RLS diaktifkan untuk semua tabel public", () => {
    expect(sql).toMatch(/for t in select tablename from pg_tables where schemaname = 'public' loop[\s\S]*enable row level security/);
    // Loop RLS harus berjalan setelah semua tabel dibuat (tidak ada create table sesudahnya di file yang sama).
    const rls = sql.indexOf("enable row level security");
    expect(sql.indexOf("create table", rls)).toBe(-1);
  });

  it("satu check-in valid per tamu & kode tamu tidak pendek", () => {
    expect(sql).toContain("create unique index checkins_one_valid_per_guest on public.checkins(guest_id) where status = 'valid'");
    expect(sql).toMatch(/code text not null unique check \(length\(code\) >= 10\)/);
  });

  it("semua bucket privat dan tidak ada kebijakan baca publik", () => {
    const buckets = [...sql.matchAll(/\('([a-z-]+)',\s+'\1',\s+(true|false)/g)];
    expect(buckets.length).toBeGreaterThanOrEqual(4);
    expect(buckets.every((b) => b[2] === "false")).toBe(true);
    expect(sql).not.toMatch(/on storage\.objects/);
  });

  it("tidak ada kebijakan yang membuka data ke semua pengguna login", () => {
    expect(sql).not.toMatch(/auth\.role\(\)\s*=\s*'authenticated'/);
    expect(sql).not.toMatch(/using \(true\)/);
    expect(sql.toLowerCase()).not.toContain("service_role_key");
  });
});
