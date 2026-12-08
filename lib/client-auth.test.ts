import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminSession } from "@/lib/auth";
import { setDatabaseForTests } from "@/lib/db";
import { setEmailServiceForTests, type EmailMessage } from "@/lib/email";
import type { ClientAuthPort } from "@/lib/supabase/client-auth";
import { createSeededDatabase } from "@/supabase/tests/seeded";
import * as auth from "./client-auth";

/**
 * Alur akun klien di Supabase Auth (port palsu menggantikan server Auth; data di PGlite + RLS).
 * Kata sandi tidak pernah masuk tabel clients; akun admin tidak pernah tertaut ke klien.
 */

vi.setConfig({ testTimeout: 60_000, hookTimeout: 120_000 });

let pg: PGlite;
let admin: AdminSession;
const sent: EmailMessage[] = [];

type User = { id: string; email: string; password: string | null };
/** Server Auth palsu: pengguna di auth.users (agar relasi clients.auth_user_id berlaku). */
function fakeAuth() {
  const users = new Map<string, User>();
  const calls: string[] = [];
  let session: string | null = null;
  const tokens = new Map<string, string>();
  const byEmail = (email: string) => [...users.values()].find((u) => u.email === email);
  const port: ClientAuthPort = {
    async currentUserId() {
      return session;
    },
    async signIn(email, password) {
      const u = byEmail(email);
      if (!u || !u.password || u.password !== password) return null;
      session = u.id;
      return u.id;
    },
    async signOut(scope) {
      calls.push(`signOut:${scope}`);
      if (scope === "local") session = null;
    },
    async passwordMatches(email, password) {
      return byEmail(email)?.password === password;
    },
    async createUser(email, password) {
      const existing = byEmail(email) ?? (await pg.query("select 1 from auth.users where email = $1", [email])).rows[0];
      if (existing) return "exists";
      const id = crypto.randomUUID();
      await pg.query("insert into auth.users (id, email) values ($1, $2)", [id, email]);
      users.set(id, { id, email, password });
      return { id };
    },
    async deleteUser(id) {
      users.delete(id);
      calls.push(`delete:${id}`);
    },
    async recoveryTokenHash(email) {
      const u = byEmail(email);
      if (!u) return null;
      const t = `tok${crypto.randomUUID().replaceAll("-", "")}`;
      tokens.set(t, u.id);
      return t;
    },
    async verifyRecovery(t) {
      const id = tokens.get(t) ?? null;
      tokens.delete(t);
      if (id) session = id;
      return id;
    },
    async updatePassword(password) {
      if (!session) return false;
      users.get(session)!.password = password;
      return true;
    },
    async googleSignInUrl(redirectTo) {
      return `https://accounts.test/?r=${encodeURIComponent(redirectTo)}`;
    },
    async exchangeCode(code) {
      const [email, name] = code.split("|");
      let u = byEmail(email);
      if (!u) {
        const r = await port.createUser(email, null);
        if (r === "exists") {
          // Akun yang sudah ada di auth.users (mis. admin): Google menaut ke pengguna yang sama.
          const [row] = (await pg.query<{ id: string }>("select id from auth.users where email = $1", [email])).rows;
          users.set(row.id, { id: row.id, email, password: null });
          u = users.get(row.id)!;
        } else u = users.get(r.id)!;
      }
      session = u.id;
      return { id: u.id, email, name };
    },
  };
  auth.setClientAuthPortForTests(port);
  return { port, users, calls, session: () => session };
}

async function clientRow(email: string) {
  return (await pg.query<{ id: string; auth_user_id: string | null; phone: string; name: string }>("select id, auth_user_id, phone, name from clients where email = $1", [email])).rows[0];
}

beforeAll(async () => {
  vi.stubEnv("DATA_STORE", "supabase");
  ({ pg, admin } = await createSeededDatabase());
  setEmailServiceForTests({ provider: "log", send: async (m) => void sent.push(m) });
}, 120_000);

afterAll(() => {
  setDatabaseForTests(null);
  setEmailServiceForTests(null);
  auth.setClientAuthPortForTests(null);
  vi.unstubAllEnvs();
});

beforeEach(() => {
  vi.stubEnv("DATA_STORE", "supabase");
  sent.length = 0;
});

const NEW = { name: "Klien Baru", email: "baru@contoh.test", phone: "0812-1111-2222", institution: "", password: "rahasia123" };

describe("daftar & masuk", () => {
  it("daftar: akun Auth + baris klien tertaut, langsung masuk; kata sandi tidak di tabel", async () => {
    const f = fakeAuth();
    const r = await auth.registerClientAccount(NEW);
    expect(r.ok).toBe(true);
    const row = await clientRow(NEW.email);
    expect(row.auth_user_id).toBe(f.session());
    expect(await auth.currentSupabaseClient()).toMatchObject({ id: row.id, email: NEW.email });
    const cols = (await pg.query<{ column_name: string }>("select column_name from information_schema.columns where table_name = 'clients'")).rows.map((c) => c.column_name);
    expect(cols.some((c) => c.includes("password"))).toBe(false);
  });

  it("email yang sudah terdaftar ditolak tanpa membuat akun Auth", async () => {
    const f = fakeAuth();
    const r = await auth.registerClientAccount({ ...NEW, name: "Lain" });
    expect(r).toMatchObject({ ok: false, fieldErrors: { email: "Email sudah terdaftar." } });
    expect(f.users.size).toBe(0);
    // Email akun admin juga ditolak (akun Auth sudah ada).
    expect((await auth.registerClientAccount({ ...NEW, email: "admin@contoh.test" })).ok).toBe(false);
  });

  it("akun Auth tanpa baris klien (admin) tidak bisa masuk portal klien", async () => {
    const f = fakeAuth();
    const id = crypto.randomUUID();
    f.users.set(id, { id, email: "admin@contoh.test", password: "x" });
    expect(await auth.signInClient("admin@contoh.test", "x")).toBe("invalid");
    expect(f.calls).toContain("signOut:local");
    expect(f.session()).toBeNull();
  });
});

describe("lupa kata sandi (link lewat email)", () => {
  it("email tidak terdaftar: tidak ada email terkirim", async () => {
    fakeAuth();
    await auth.requestClientPasswordReset("tidak-ada@contoh.test");
    expect(sent).toHaveLength(0);
  });

  it("klien buatan admin (tanpa akun) dibuatkan akun baru, link dikirim ke emailnya, lalu sandi baru berlaku", async () => {
    const f = fakeAuth();
    const [c] = (await pg.query<{ id: string; email: string }>("select id, email from clients where auth_user_id is null order by ord limit 1")).rows;
    await auth.requestClientPasswordReset(c.email);
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe(c.email);
    const token = /\/klien\/atur-sandi\/([A-Za-z0-9]+)/.exec(sent[0].text)![1];
    expect((await clientRow(c.email)).auth_user_id).not.toBeNull();

    expect((await auth.resetClientPassword("salah-token-xxxxxxxxxxxx", "baru12345")).ok).toBe(false);
    expect((await auth.resetClientPassword(token, "baru12345")).ok).toBe(true);
    expect(f.calls).toContain("signOut:others");
    expect(await auth.signInClient(c.email, "baru12345")).toBe("ok");
    // Token sekali pakai.
    expect((await auth.resetClientPassword(token, "lain12345")).ok).toBe(false);
    expect((await pg.query("select 1 from audit_logs where action = 'client_password_reset'")).rows.length).toBeGreaterThan(0);
  });

  it("email klien yang sudah dipakai akun Auth lain (mis. admin) tidak pernah ditautkan", async () => {
    fakeAuth();
    await pg.query("insert into clients (vendor_id, name, email, phone) values ($1, 'Kembar Admin', 'admin@contoh.test', '')", [admin.vendorId]);
    await auth.requestClientPasswordReset("admin@contoh.test");
    expect(sent).toHaveLength(0);
    expect((await clientRow("admin@contoh.test")).auth_user_id).toBeNull();
  });

  it("ganti kata sandi butuh kata sandi saat ini", async () => {
    fakeAuth();
    await auth.registerClientAccount({ ...NEW, email: "ganti@contoh.test" });
    const me = (await auth.currentSupabaseClient())!;
    expect((await auth.changeClientPassword(me, "keliru", "baru12345")).ok).toBe(false);
    expect((await auth.changeClientPassword(me, NEW.password, "baru12345")).ok).toBe(true);
  });
});

describe("masuk dengan Google", () => {
  it("pengguna Google baru → akun klien dibuat, diminta melengkapi No. HP", async () => {
    fakeAuth();
    const r = await auth.completeGoogleSignIn("google.baru@gmail.com|Budi Google");
    expect(r).toEqual({ ok: true, data: { needsPhone: true } });
    const row = await clientRow("google.baru@gmail.com");
    expect(row).toMatchObject({ name: "Budi Google", phone: "" });
    expect(row.auth_user_id).not.toBeNull();
  });

  it("email Google sama dengan klien buatan admin → ditautkan ke klien itu", async () => {
    fakeAuth();
    const [c] = (await pg.query<{ id: string; email: string }>("select id, email from clients where auth_user_id is null and phone <> '' order by ord limit 1")).rows;
    const r = await auth.completeGoogleSignIn(`${c.email}|Nama Google`);
    expect(r).toEqual({ ok: true, data: { needsPhone: false } });
    expect((await clientRow(c.email)).id).toBe(c.id);
    expect((await clientRow(c.email)).auth_user_id).not.toBeNull();
  });

  it("akun admin ditolak dan sesinya dicabut", async () => {
    const f = fakeAuth();
    const r = await auth.completeGoogleSignIn("lain@contoh.test|Admin Lain");
    expect(r.ok).toBe(false);
    expect(f.session()).toBeNull();
  });
});
