import "server-only";
import postgres from "postgres";
import type { Database, Q } from "./types";

/**
 * Koneksi ke Postgres Supabase lewat pooler (DATABASE_URL, mode transaksi port 6543).
 * prepare:false wajib untuk pooler mode transaksi. Satu pool per proses (bertahan saat HMR dev).
 */
const g = globalThis as typeof globalThis & { __digivitSql?: postgres.Sql };

function sql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL belum diisi di environment server.");
  g.__digivitSql ??= postgres(url, { prepare: false, max: 5, idle_timeout: 20, connect_timeout: 10 });
  return g.__digivitSql;
}

export const postgresDatabase: Database = {
  async transaction(fn) {
    return sql().begin(async (tx) => {
      const q: Q = {
        query: (text, params = []) => tx.unsafe(text, params as postgres.ParameterOrJSON<never>[]) as never,
      };
      return fn(q);
    }) as never;
  },
};
