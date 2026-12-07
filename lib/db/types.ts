/**
 * Antarmuka akses Postgres yang dipakai lapisan data (Tahap 6).
 * Implementasi: postgres.js ke pooler Supabase (produksi) atau PGlite (tes).
 * Query SELALU berparameter ($1, $2, …). Jangan menyambung nilai dari pengguna ke teks SQL.
 */
export interface Q {
  query<T = Record<string, unknown>>(text: string, params?: readonly unknown[]): Promise<T[]>;
}

export interface Database {
  /** Menjalankan fn dalam satu transaksi: semua tersimpan, atau batal seluruhnya bila fn melempar galat. */
  transaction<T>(fn: (q: Q) => Promise<T>): Promise<T>;
}
