import { AsyncLocalStorage } from "node:async_hooks";
import type { MockDb } from "./mock-db";

/** Data unit kerja Supabase yang sedang berjalan (lihat lib/data/unit.ts). */
export const unitStorage = new AsyncLocalStorage<MockDb>();
