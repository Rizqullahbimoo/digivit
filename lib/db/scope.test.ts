import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestPostgres, pgliteDatabase } from "@/supabase/tests/harness";
import { withIdentity } from "./scope";
import type { Database } from "./types";

const VENDOR_A = "00000000-0000-0000-0000-00000000000a";
const VENDOR_B = "00000000-0000-0000-0000-00000000000b";
const ADMIN_A = "00000000-0000-0000-0000-0000000000a1";

let pg: PGlite;
let db: Database;

beforeAll(async () => {
  pg = await createTestPostgres();
  db = pgliteDatabase(pg);
  await pg.exec(`
    insert into auth.users values ('${ADMIN_A}','a');
    insert into vendors(id,name) values ('${VENDOR_A}','A'),('${VENDOR_B}','B');
    insert into admin_users(id,vendor_id,name,email) values ('${ADMIN_A}','${VENDOR_A}','Admin A','a');
    insert into packages(vendor_id,name,max_invites,price) values ('${VENDOR_A}','PA',10,1),('${VENDOR_B}','PB',10,1);
  `);
}, 60_000);

afterAll(async () => {
  await pg?.close();
});

const admin = { role: "authenticated" as const, sub: ADMIN_A };

describe("withIdentity", () => {
  it("admin hanya melihat data vendornya (RLS berlaku)", async () => {
    const vendors = await withIdentity(db, admin, (q) => q.query<{ id: string }>("select id from vendors"));
    expect(vendors.map((v) => v.id)).toEqual([VENDOR_A]);
  });

  it("service role melihat semua", async () => {
    const vendors = await withIdentity(db, { role: "service_role" }, (q) => q.query("select id from vendors"));
    expect(vendors).toHaveLength(2);
  });

  it("identitas tidak bocor ke transaksi berikutnya", async () => {
    await withIdentity(db, admin, (q) => q.query("select 1"));
    const r = await pg.query<{ u: string | null; r: string }>("select auth.uid() u, current_user r");
    expect(r.rows[0].u).toBeNull();
    expect(r.rows[0].r).not.toBe("authenticated");
  });

  it("galat membatalkan seluruh transaksi", async () => {
    await expect(
      withIdentity(db, admin, async (q) => {
        await q.query("insert into packages(vendor_id,name,max_invites,price) values ($1,'Batal',10,1)", [VENDOR_A]);
        throw new Error("gagal di tengah");
      }),
    ).rejects.toThrow("gagal di tengah");
    const r = await pg.query("select 1 from packages where name = 'Batal'");
    expect(r.rows).toHaveLength(0);
  });

  it("admin tidak bisa menulis ke vendor lain", async () => {
    await expect(
      withIdentity(db, admin, (q) => q.query("insert into packages(vendor_id,name,max_invites,price) values ($1,'Curang',10,1)", [VENDOR_B])),
    ).rejects.toThrow();
  });
});
