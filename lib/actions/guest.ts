"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { submitRsvp } from "@/lib/data/invitation";
import { serviceUnit } from "@/lib/data/unit";
import { RSVP_MESSAGE_MAX } from "@/lib/domain/invitation";
import { RateLimiter } from "@/lib/domain/rate-limit";
import type { ActionResult } from "@/lib/domain/types";

/** RSVP dari halaman tamu (publik). Akses lewat kode acak; dibatasi laju per kode & IP. */
const limiter = new RateLimiter(20, 10 * 60_000);

const schema = z.object({
  code: z.string().min(10).max(40),
  status: z.enum(["attending", "not_attending"], { error: "Pilih Hadir atau Tidak Hadir." }),
  companions: z.number().int().min(0).max(50),
  message: z.string().max(RSVP_MESSAGE_MAX + 50),
});

export async function submitRsvpAction(input: { code: string; status: string; companions: number; message: string }): Promise<ActionResult> {
  const p = schema.safeParse(input);
  if (!p.success) return { ok: false, message: "Periksa kembali isian Anda." };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "lokal";
  if (!limiter.take(`${p.data.code}:${ip}`)) return { ok: false, message: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." };
  // Kode tamu acak = akses (sama dengan link pribadi /g); disimpan server dengan service role.
  const r = await serviceUnit(() => submitRsvp(p.data.code, { status: p.data.status, companions: p.data.companions, message: p.data.message }));
  if (!r.ok) return { ok: false, message: r.reason, fieldErrors: r.fieldErrors };
  refresh();
  return { ok: true, message: p.data.status === "attending" ? "Terima kasih, kehadiran Anda tercatat." : "Terima kasih atas konfirmasinya." };
}
