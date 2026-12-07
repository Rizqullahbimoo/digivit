"use server";

import { cookies, headers } from "next/headers";
import { z } from "zod";
import { findUsherByToken } from "@/lib/data/checkins";
import { audit } from "@/lib/data/mutations";
import { readAs, serviceUnit, SERVICE_READER } from "@/lib/data/unit";
import { usherAccessState, USHER_ACCESS_MESSAGE } from "@/lib/domain/checkin";
import { verifyPin } from "@/lib/domain/codes";
import { RateLimiter } from "@/lib/domain/rate-limit";
import { cookiePath, createSessionValue, USHER_COOKIE } from "@/lib/usher-session";

/** 5 percobaan PIN salah per link per 10 menit, dan 20 per alamat IP (cegah tebak PIN). */
const g = globalThis as typeof globalThis & { __usherPinLimit?: { token: RateLimiter; ip: RateLimiter } };
const limits = (g.__usherPinLimit ??= { token: new RateLimiter(5, 10 * 60_000), ip: new RateLimiter(20, 10 * 60_000) });

export type LoginResult = { ok: true } | { ok: false; message: string };

export async function usherLogin(token: string, pin: string): Promise<LoginResult> {
  const parsed = z.object({ token: z.string().min(8).max(80), pin: z.string().regex(/^\d{4,6}$/) }).safeParse({ token, pin });
  if (!parsed.success) return { ok: false, message: "PIN terdiri dari 6 angka." };

  const found = await readAs(SERVICE_READER, () => findUsherByToken(parsed.data.token));
  if (!found) return { ok: false, message: "Link usher tidak valid. Minta link baru ke admin." };
  const state = usherAccessState(found.usher, found.event, new Date());
  if (state !== "active") return { ok: false, message: USHER_ACCESS_MESSAGE[state] };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "lokal";
  const tKey = found.usher.id;
  if (limits.token.retryAfter(tKey) > 0 || limits.ip.retryAfter(ip) > 0) {
    const wait = Math.max(limits.token.retryAfter(tKey), limits.ip.retryAfter(ip));
    return { ok: false, message: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(wait / 60)} menit.` };
  }
  if (!verifyPin(parsed.data.pin, found.usher.pinHash)) {
    limits.token.take(tKey);
    limits.ip.take(ip);
    const left = limits.token.remaining(tKey);
    return { ok: false, message: left > 0 ? `PIN salah. Sisa ${left} percobaan.` : "PIN salah. Akses dikunci sementara 10 menit." };
  }
  limits.token.reset(tKey);

  const s = createSessionValue(found.usher.id, found.usher.validUntil);
  (await cookies()).set(USHER_COOKIE, s.value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && !(process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith("http://"),
    path: cookiePath(parsed.data.token),
    expires: s.expires,
  });
  await serviceUnit(() => audit({ eventId: found.event.id, actor: found.usher.label, action: "usher_login", summary: `Usher "${found.usher.label}" masuk.` }));
  return { ok: true };
}

export async function usherLogout(token: string) {
  if (typeof token !== "string" || token.length > 80) return;
  (await cookies()).delete({ name: USHER_COOKIE, path: cookiePath(token) });
}
