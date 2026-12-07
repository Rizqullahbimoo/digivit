import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Database, Q } from "@/lib/db/types";

/**
 * Postgres lokal (PGlite, WASM) dengan semua migrasi + tiruan minimal auth/storage Supabase.
 * Dipakai tes RLS dan tes lapisan data. auth.uid() membaca klaim seperti Supabase:
 * request.jwt.claim.sub atau request.jwt.claims->>'sub'.
 */
export async function createTestPostgres() {
  const pg = new PGlite();
  await pg.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth; create schema storage;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$
      select coalesce(
        nullif(current_setting('request.jwt.claim.sub', true), ''),
        nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'
      )::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    grant usage on schema public, auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  `);
  const dir = join(process.cwd(), "supabase", "migrations");
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) await pg.exec(readFileSync(join(dir, f), "utf8"));
  return pg;
}

/** Adaptor PGlite → antarmuka Database lapisan data. */
export function pgliteDatabase(pg: PGlite): Database {
  return {
    transaction: (fn) =>
      pg.transaction(async (tx) => {
        const q: Q = { query: async (text, params) => (await tx.query(text, params ? [...params] : undefined)).rows as never };
        return fn(q);
      }),
  };
}
