import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { usherAccessState, USHER_ACCESS_MESSAGE } from "@/lib/domain/checkin";
import { findUsherByToken } from "@/lib/data/checkins";
import { readAs, SERVICE_READER } from "@/lib/data/unit";

/**
 * Sesi usher setelah PIN benar (PRD US-A08, U1). Cookie httpOnly bertanda tangan HMAC,
 * berlaku untuk path link usher saja, berakhir paling lambat di batas akses (H+1).
 * DEMO: bila USHER_SESSION_SECRET kosong, rahasia acak per proses dipakai (sesi hilang saat restart).
 */
const g = globalThis as typeof globalThis & { __digivitUsherSecret?: string };
function secret() {
  const fromEnv = process.env.USHER_SESSION_SECRET;
  if (fromEnv && fromEnv.length >= 32) return fromEnv;
  g.__digivitUsherSecret ??= randomBytes(32).toString("hex");
  return g.__digivitUsherSecret;
}

export const USHER_COOKIE = "dgv_usher";
const MAX_SESSION_MS = 18 * 60 * 60 * 1000;

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function cookiePath(token: string) {
  return `/u/${token}`;
}

export function createSessionValue(usherId: string, validUntil: string, nowMs = Date.now()) {
  const exp = Math.min(Date.parse(validUntil), nowMs + MAX_SESSION_MS);
  const payload = `${usherId}.${exp}`;
  return { value: `${payload}.${sign(payload)}`, expires: new Date(exp) };
}

function readSessionValue(value: string | undefined, nowMs = Date.now()) {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [usherId, expRaw, sig] = parts;
  const expected = Buffer.from(sign(`${usherId}.${expRaw}`));
  const got = Buffer.from(sig);
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
  if (!(Number(expRaw) > nowMs)) return null;
  return { usherId };
}

export type UsherSession =
  | { ok: true; usher: NonNullable<ReturnType<typeof findUsherByToken>>["usher"]; event: NonNullable<ReturnType<typeof findUsherByToken>>["event"] }
  | { ok: false; reason: "not_found" | "session" | "access"; message: string };

/** Cek token link + cookie sesi + masa berlaku akses. Dipanggil di setiap halaman dan API usher. */
export async function getUsherSession(token: string): Promise<UsherSession> {
  await connection();
  const found = await readAs(SERVICE_READER, () => findUsherByToken(token));
  if (!found) return { ok: false, reason: "not_found", message: "Link usher tidak valid." };
  const state = usherAccessState(found.usher, found.event, new Date());
  if (state !== "active") return { ok: false, reason: "access", message: USHER_ACCESS_MESSAGE[state] };
  const store = await cookies();
  const s = readSessionValue(store.get(USHER_COOKIE)?.value);
  if (!s || s.usherId !== found.usher.id) return { ok: false, reason: "session", message: "Sesi berakhir. Masukkan PIN lagi." };
  return { ok: true, ...found };
}
