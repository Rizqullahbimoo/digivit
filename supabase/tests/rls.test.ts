import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestPostgres } from "./harness";

/**
 * Uji migrasi + RLS di Postgres sungguhan (PGlite, WASM) — tanpa Docker/akun Supabase.
 * auth.users, auth.uid(), storage.buckets, dan peran anon/authenticated/service_role ditiru minimal.
 * Setiap kebijakan baru wajib ditambah tesnya di sini (skill supabase-db-rls).
 */
const U = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
const ADMIN_A = U(1);
const ADMIN_B = U(2);
const KLIEN_TERKUNCI = U(3);
const KLIEN_LUNAS = U(4);
const EVT_K1 = "30000000-0000-0000-0000-000000000001";
const EVT_VB = "30000000-0000-0000-0000-000000000003";
const GUEST_K1 = "40000000-0000-0000-0000-000000000001";

let db: PGlite;

beforeAll(async () => {
  db = await createTestPostgres();

  await db.exec(`
    insert into auth.users values ('${ADMIN_A}','a'),('${ADMIN_B}','b'),('${KLIEN_TERKUNCI}','k1'),('${KLIEN_LUNAS}','k2');
    insert into vendors(id,name) values ('${U(5)}','Vendor A'),('${U(6)}','Vendor B');
    insert into vendor_settings(vendor_id, vendor_name) values ('${U(5)}','A'),('${U(6)}','B');
    insert into admin_users(id,vendor_id,name,email) values ('${ADMIN_A}','${U(5)}','Admin A','a'),('${ADMIN_B}','${U(6)}','Admin B','b');
    insert into packages(id,vendor_id,name,max_invites,price,is_active) values
      ('${U(7)}','${U(5)}','Paket aktif',100,1000,true),('${U(8)}','${U(5)}','Paket nonaktif',100,1000,false);
    insert into clients(id,vendor_id,auth_user_id,name,email) values
      ('10000000-0000-0000-0000-000000000001','${U(5)}','${KLIEN_TERKUNCI}','Klien 1','k1'),
      ('10000000-0000-0000-0000-000000000002','${U(5)}','${KLIEN_LUNAS}','Klien 2','k2');
    insert into orders(id,order_number,vendor_id,client_id,package_id,package_snapshot,total_amount,dp_amount,event_details,results_locked) values
      ('20000000-0000-0000-0000-000000000001','ORD-1','${U(5)}','10000000-0000-0000-0000-000000000001','${U(7)}','{}',1000,500,'{}',true),
      ('20000000-0000-0000-0000-000000000002','ORD-2','${U(5)}','10000000-0000-0000-0000-000000000002','${U(7)}','{}',1000,500,'{}',false);
    insert into events(id,vendor_id,order_id,name,type,starts_at,walkin_token) values
      ('${EVT_K1}','${U(5)}','20000000-0000-0000-0000-000000000001','Acara K1','wedding',now(),'walkin-token-acara-1'),
      ('30000000-0000-0000-0000-000000000002','${U(5)}','20000000-0000-0000-0000-000000000002','Acara K2','wedding',now(),'walkin-token-acara-2'),
      ('${EVT_VB}','${U(6)}',null,'Acara Vendor B','formal',now(),'walkin-token-acara-3');
    update orders set event_id='${EVT_K1}' where id='20000000-0000-0000-0000-000000000001';
    update orders set event_id='30000000-0000-0000-0000-000000000002' where id='20000000-0000-0000-0000-000000000002';
    insert into guests(id,event_id,code,name) values
      ('${GUEST_K1}','${EVT_K1}','KODEAAAAAA1','Tamu K1'),
      ('40000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000002','KODEAAAAAA2','Tamu K2'),
      ('40000000-0000-0000-0000-000000000003','${EVT_VB}','KODEAAAAAA3','Tamu VB');
    insert into checkins(event_id,guest_id,checked_in_at,method) values
      ('${EVT_K1}','${GUEST_K1}',now(),'qr'),
      ('30000000-0000-0000-0000-000000000002','40000000-0000-0000-0000-000000000002',now(),'qr'),
      ('${EVT_VB}','40000000-0000-0000-0000-000000000003',now(),'qr');
    insert into payments(order_id,type,method,amount,due_at) values ('20000000-0000-0000-0000-000000000001','dp','gateway',500,now());
  `);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

type Role = "anon" | "authenticated" | "service_role";

async function as<T>(role: Role, sub: string | null, fn: () => Promise<T>): Promise<T> {
  await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub', '${sub ?? ""}', false);`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role;");
  }
}

const count = (role: Role, sub: string | null, q: string) => as(role, sub, async () => Number((await db.query<{ n: number }>(q)).rows[0].n));

/** Ditolak = error, atau tidak ada baris yang terkena (RLS menyembunyikan baris). */
async function denied(role: Role, sub: string | null, q: string) {
  return as(role, sub, () => db.query(q).then((r) => (r.affectedRows ?? 0) === 0, () => true));
}

describe("RLS: admin hanya vendor sendiri", () => {
  it("admin vendor A melihat acara, tamu, check-in, paket vendornya saja", async () => {
    expect(await count("authenticated", ADMIN_A, "select count(*) n from events")).toBe(2);
    expect(await count("authenticated", ADMIN_A, "select count(*) n from guests")).toBe(2);
    expect(await count("authenticated", ADMIN_A, "select count(*) n from checkins")).toBe(2);
    expect(await count("authenticated", ADMIN_A, "select count(*) n from packages")).toBe(2);
  });
  it("admin vendor A tidak bisa menulis ke acara vendor B", async () => {
    expect(await denied("authenticated", ADMIN_A, `insert into guests(event_id,code,name) values ('${EVT_VB}','KODEBBBBBB9','x')`)).toBe(true);
  });
  it("admin vendor B tidak melihat data vendor A", async () => {
    expect(await count("authenticated", ADMIN_B, "select count(*) n from events")).toBe(1);
    expect(await count("authenticated", ADMIN_B, "select count(*) n from orders")).toBe(0);
  });
});

describe("RLS: klien hanya pesanan & acara sendiri", () => {
  it("melihat pesanan, acara, tamu, dan pembayaran miliknya saja", async () => {
    expect(await count("authenticated", KLIEN_TERKUNCI, "select count(*) n from orders")).toBe(1);
    expect(await count("authenticated", KLIEN_TERKUNCI, "select count(*) n from events")).toBe(1);
    expect(await count("authenticated", KLIEN_TERKUNCI, "select count(*) n from guests")).toBe(1);
    expect(await count("authenticated", KLIEN_TERKUNCI, "select count(*) n from payments")).toBe(1);
    expect(await count("authenticated", KLIEN_TERKUNCI, "select count(*) n from clients")).toBe(1);
  });
  it("hasil buku tamu (check-in) terkunci sampai lunas", async () => {
    expect(await count("authenticated", KLIEN_TERKUNCI, "select count(*) n from checkins")).toBe(0);
    expect(await count("authenticated", KLIEN_LUNAS, "select count(*) n from checkins")).toBe(1);
  });
  it("tidak bisa mengubah status bayar, membuka kunci hasil, atau menulis tamu langsung", async () => {
    expect(await denied("authenticated", KLIEN_TERKUNCI, "update payments set status='paid'")).toBe(true);
    expect(await denied("authenticated", KLIEN_TERKUNCI, "update orders set results_locked=false")).toBe(true);
    expect(await denied("authenticated", KLIEN_TERKUNCI, `insert into guests(event_id,code,name) values ('${EVT_K1}','KODECCCCCC9','x')`)).toBe(true);
    expect(await denied("authenticated", KLIEN_TERKUNCI, "select public.next_invoice_seq()")).toBe(true);
  });
});

describe("RLS: publik", () => {
  it("anon hanya melihat paket aktif", async () => {
    expect(await count("anon", null, "select count(*) n from packages")).toBe(1);
    for (const t of ["guests", "events", "orders", "checkins", "clients", "invitations"]) expect(await count("anon", null, `select count(*) n from ${t}`), t).toBe(0);
  });
});

describe("aturan data", () => {
  it("RLS aktif di semua tabel public", async () => {
    const r = await db.query<{ n: number }>("select count(*) n from pg_tables where schemaname='public' and not rowsecurity");
    expect(Number(r.rows[0].n)).toBe(0);
  });
  it("hanya satu check-in valid per tamu; duplikat tetap tercatat", async () => {
    expect(await denied("service_role", null, `insert into checkins(event_id,guest_id,checked_in_at,method) values ('${EVT_K1}','${GUEST_K1}',now(),'qr')`)).toBe(true);
    expect(await denied("service_role", null, `insert into checkins(event_id,guest_id,checked_in_at,method,status) values ('${EVT_K1}','${GUEST_K1}',now(),'qr','duplicate')`)).toBe(false);
  });
  it("kode tamu minimal 10 karakter", async () => {
    expect(await denied("service_role", null, `insert into guests(event_id,code,name) values ('${EVT_K1}','PENDEK','x')`)).toBe(true);
  });
  it("satu file musik per acara", async () => {
    const ins = `insert into invitation_music(event_id,title,mime,size,storage_path,uploaded_by) values ('${EVT_K1}','Lagu','audio/mpeg',1000,'p/${Math.random()}','admin')`;
    expect(await denied("service_role", null, ins)).toBe(false);
    expect(await denied("service_role", null, ins)).toBe(true);
  });
  it("semua bucket privat", async () => {
    const r = await db.query<{ n: number }>("select count(*) n from storage.buckets where public");
    expect(Number(r.rows[0].n)).toBe(0);
  });
});

describe("pengerasan fungsi (migrasi 20261207000004)", () => {
  it("tidak ada fungsi security definer di skema public (tidak bisa dipanggil lewat API)", async () => {
    const r = await db.query<{ proname: string }>(
      "select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prosecdef",
    );
    expect(r.rows.map((x) => x.proname)).toEqual([]);
  });

  it("semua fungsi di public & private mengunci search_path", async () => {
    const r = await db.query<{ fn: string }>(
      `select n.nspname || '.' || p.proname fn from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in ('public','private') and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')`,
    );
    expect(r.rows.map((x) => x.fn)).toEqual([]);
  });

  it("fungsi bantu RLS ada di private dan kebijakan tetap memakainya", async () => {
    const r = await db.query<{ n: number }>(
      "select count(*) n from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'private' and p.prosecdef",
    );
    expect(Number(r.rows[0].n)).toBe(9);
    // Kebijakan admin masih berjalan setelah fungsi dipindah (dibuktikan juga oleh tes RLS di atas).
    expect(await count("authenticated", ADMIN_A, "select count(*) n from orders")).toBe(2);
  });

  it("penomoran pesanan: authenticated & service_role boleh, anon tidak", async () => {
    const allowed = (role: Role, sub: string | null, q: string) => as(role, sub, () => db.query(q).then(() => true, () => false));
    expect(await allowed("anon", null, "select private.next_order_seq()")).toBe(false);
    expect(await allowed("anon", null, "select private.my_vendor_id()")).toBe(false);
    expect(await allowed("authenticated", ADMIN_A, "select private.next_order_seq()")).toBe(true);
    expect(await allowed("service_role", null, "select private.next_invoice_seq()")).toBe(true);
  });

  it("trigger updated_at tetap berjalan dengan search_path kosong", async () => {
    await db.exec("update orders set updated_at = '2000-01-01' where id = '20000000-0000-0000-0000-000000000002'");
    const r = await db.query<{ y: number }>("select extract(year from updated_at)::int y from orders where id = '20000000-0000-0000-0000-000000000002'");
    expect(r.rows[0].y).toBeGreaterThan(2000);
  });
});

describe("performa (migrasi 20261207000005)", () => {
  it("setiap foreign key punya indeks penutup", async () => {
    const r = await db.query<{ fk: string }>(`
      select c.conname fk from pg_constraint c
      where c.contype = 'f' and c.connamespace = 'public'::regnamespace
        and not exists (
          select 1 from pg_index i
          where i.indrelid = c.conrelid
            and (i.indkey::int2[])[0:array_length(c.conkey, 1) - 1] = c.conkey
        )`);
    expect(r.rows.map((x) => x.fk)).toEqual([]);
  });

  it("kebijakan klien yang dioptimalkan tetap membatasi data", async () => {
    expect(await count("authenticated", KLIEN_TERKUNCI, "select count(*) n from vendor_settings")).toBe(1);
    expect(await count("authenticated", KLIEN_TERKUNCI, "select count(*) n from clients")).toBe(1);
    expect(await count("anon", null, "select count(*) n from vendor_settings")).toBe(0);
    expect(await count("authenticated", ADMIN_B, "select count(*) n from clients")).toBe(0);
  });
});
