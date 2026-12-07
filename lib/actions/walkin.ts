"use server";

import { headers } from "next/headers";
import { findEventByWalkinToken, recordWalkin } from "@/lib/data/checkins";
import { selfWalkinOpen } from "@/lib/domain/checkin";
import { RateLimiter } from "@/lib/domain/rate-limit";
import type { WalkinDraft } from "@/lib/domain/walkin";
import { readAs, serviceUnit, SERVICE_READER } from "@/lib/data/unit";

/**
 * Proteksi spam form publik (PRD F-FRM-05): 10 kiriman per IP per 10 menit (kiosk: 120, karena
 * satu tablet dipakai banyak tamu; penanda kiosk datang dari browser sehingga tetap dibatasi),
 * 300 per acara per jam, plus honeypot.
 */
const g = globalThis as typeof globalThis & { __walkinLimit?: { ip: RateLimiter; kiosk: RateLimiter; event: RateLimiter } };
const limits = (g.__walkinLimit ??= { ip: new RateLimiter(10, 10 * 60_000), kiosk: new RateLimiter(120, 10 * 60_000), event: new RateLimiter(300, 60 * 60_000) });

export type SelfWalkinResult =
  | { ok: true; name: string; at: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };

export async function submitSelfWalkin(input: { token: string; ref: string; data: WalkinDraft; website?: string; kiosk?: boolean }): Promise<SelfWalkinResult> {
  if (typeof input?.token !== "string" || typeof input.ref !== "string" || input.ref.length < 8 || input.ref.length > 64) {
    return { ok: false, message: "Form tidak valid. Muat ulang halaman." };
  }
  const event = await readAs(SERVICE_READER, () => findEventByWalkinToken(input.token));
  if (!event || !selfWalkinOpen(event)) return { ok: false, message: "Form tamu untuk acara ini sedang tidak aktif." };

  // Honeypot: bot mengisi kolom tersembunyi → pura-pura berhasil, tidak disimpan.
  if (input.website) return { ok: true, name: String(input.data?.name ?? "").slice(0, 120), at: new Date().toISOString() };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "lokal";
  const perIp = input.kiosk ? limits.kiosk : limits.ip;
  if (!perIp.take(`${event.id}:${ip}`) || !limits.event.take(event.id)) {
    return { ok: false, message: "Terlalu banyak kiriman dari perangkat ini. Silakan lapor ke meja tamu." };
  }

  // Acara dicari ulang di dalam unit tulis (data terbaru transaksi ini).
  const r = await serviceUnit(() => {
    const current = findEventByWalkinToken(input.token);
    if (!current) return { ok: false as const, message: "Form tamu untuk acara ini sedang tidak aktif." };
    return recordWalkin(current, input.data, {
      ref: input.ref,
      at: new Date().toISOString(),
      offline: false,
      actor: { usher: null, deviceId: input.kiosk ? "kiosk" : "form-mandiri" },
      serverNow: new Date(),
    });
  });
  if (!r.ok) return { ok: false, message: r.message, fieldErrors: r.fieldErrors };
  return { ok: true, name: r.guest.name, at: r.checkin.checkedInAt };
}
