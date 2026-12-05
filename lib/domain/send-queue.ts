/**
 * Antrian Kirim WhatsApp semi-manual (Tahap 4b, modul M15) — logika murni, aman di server & browser.
 * Sistem TIDAK pernah mengirim pesan sendiri: hanya membentuk teks + link chat, menjaga ritme kirim,
 * dan mencatat konfirmasi operator. Tidak ada interaksi dengan halaman WhatsApp Web.
 */
import type { EventTimezone } from "@/lib/format";
import type { BroadcastRecipient, FailReason, Order, SendPace, SendRules, WaClauseRecord, WaClauseVia } from "./types";

/* ------------------------------------------------------------------ */
/* Variabel teks (F-WAQ-01)                                           */
/* ------------------------------------------------------------------ */

export const MESSAGE_VARIABLES = [
  { key: "nama_tamu", label: "Nama tamu", sample: "Budi Santoso" },
  { key: "sapaan", label: "Sapaan", sample: "Bapak" },
  { key: "nama_acara", label: "Nama acara", sample: "Pernikahan Anisa & Bima" },
  { key: "nama_mempelai", label: "Nama mempelai", sample: "Anisa & Bima" },
  { key: "nama_penyelenggara", label: "Nama penyelenggara", sample: "Keluarga Pratama" },
  { key: "tanggal", label: "Tanggal", sample: "12 Desember 2026" },
  { key: "jam", label: "Jam", sample: "11.00 WIB" },
  { key: "lokasi", label: "Lokasi", sample: "Gedung Serbaguna Contoh, Jl. Contoh Raya No. 1, Jakarta" },
  { key: "link_undangan", label: "Link undangan", sample: "https://digivit.id/g/AB3DE5GH7K" },
  { key: "link_qr", label: "Link QR", sample: "https://digivit.id/g/AB3DE5GH7K" },
  { key: "nama_klien", label: "Nama klien", sample: "Keluarga Pratama" },
] as const;

export type MessageVariable = (typeof MESSAGE_VARIABLES)[number]["key"];
export type MessageVars = Record<MessageVariable, string>;
const VARIABLE_KEYS = new Set<string>(MESSAGE_VARIABLES.map((v) => v.key));
export const REQUIRED_VARIABLES: MessageVariable[] = ["nama_tamu", "link_undangan"];
export const MESSAGE_MAX_LENGTH = 1500;
export const SALUTATIONS = ["Bapak", "Ibu", "Bapak/Ibu", "Saudara", "Saudari", "Saudara/i"] as const;

/** Host peta yang boleh ditulis langsung di teks (F-WAQ-63). */
const MAP_HOSTS = ["maps.google.com", "maps.app.goo.gl", "goo.gl", "google.com", "www.google.com", "g.co"];

export type TextIssue = { level: "error" | "warning"; message: string };

const VAR_RE = /\{([a-z_]+)\}/g;
const VARIANT_RE = /\[\[([^\]]*)\]\]/g;
const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"']+|\b[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.(?:com|id|co|net|org|me|ly|io|app|link|xyz|info|site|online|apk)(?:\/[^\s<>"']*)?/gi;

function hostOf(raw: string) {
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return { host: u.hostname.toLowerCase(), path: u.pathname.toLowerCase() };
  } catch {
    return null;
  }
}

/**
 * Validasi teks undangan (F-WAQ-03/05/06/08/63). `appHost` = domain Digivit (mis. "digivit.id").
 * Error = tidak boleh disimpan/disetujui. Warning = boleh, tapi perlu diperhatikan.
 */
export function validateMessageText(text: string, appHost: string): TextIssue[] {
  const issues: TextIssue[] = [];
  const t = text ?? "";
  if (!t.trim()) return [{ level: "error", message: "Teks undangan masih kosong." }];
  if (t.length > MESSAGE_MAX_LENGTH) issues.push({ level: "error", message: `Teks terlalu panjang (${t.length} karakter). Maksimal ${MESSAGE_MAX_LENGTH} karakter agar link kirim aman di semua browser.` });

  const used = new Set<string>();
  const unknown = new Set<string>();
  for (const m of t.matchAll(VAR_RE)) (VARIABLE_KEYS.has(m[1]) ? used : unknown).add(m[1]);
  for (const r of REQUIRED_VARIABLES) {
    if (!used.has(r)) issues.push({ level: "error", message: r === "nama_tamu" ? "Teks wajib memuat {nama_tamu} agar setiap pesan personal." : "Teks wajib memuat {link_undangan}, link pribadi tamu." });
  }
  if (unknown.size) issues.push({ level: "error", message: `Variabel tidak dikenal: ${[...unknown].map((u) => `{${u}}`).join(", ")}.` });
  if (/\{[^}\s]*$|\{[^}]*\s[^}]*\}/.test(t.replace(VAR_RE, ""))) issues.push({ level: "warning", message: "Ada kurung kurawal { } yang tidak membentuk variabel. Periksa ejaan variabel." });

  for (const m of t.matchAll(VARIANT_RE)) {
    const opts = m[1].split("|").map((x) => x.trim());
    if (opts.length < 2 || opts.length > 3 || opts.some((o) => !o)) {
      issues.push({ level: "error", message: `Varian "${m[0]}" harus berisi 2 sampai 3 pilihan yang tidak kosong, dipisah tanda |.` });
    }
    if (/\[\[|\{/.test(m[1])) issues.push({ level: "error", message: "Varian tidak boleh berisi variabel atau varian lain." });
  }
  if (/\[\[(?![^\]]*\]\])/.test(t)) issues.push({ level: "error", message: "Ada varian [[ ]] yang tidak ditutup." });

  if (/\.apk\b/i.test(t)) issues.push({ level: "error", message: "Teks tidak boleh memuat file atau tautan .apk. Undangan Digivit cukup dibuka di browser." });
  const outside = new Set<string>();
  for (const m of t.replace(VAR_RE, " ").matchAll(URL_RE)) {
    const h = hostOf(m[0]);
    if (!h) continue;
    const isApp = h.host === appHost || h.host.endsWith(`.${appHost}`);
    const isMap = MAP_HOSTS.includes(h.host) && (h.host.startsWith("maps.") || h.host === "maps.app.goo.gl" || h.path.startsWith("/maps"));
    if (!isApp && !isMap) outside.add(h.host);
  }
  if (outside.size) issues.push({ level: "error", message: `Link selain domain Digivit dan peta tidak diizinkan: ${[...outside].join(", ")}. Pakai {link_undangan}.` });
  return issues;
}

export const hasErrors = (issues: TextIssue[]) => issues.some((i) => i.level === "error");

/** Hash string → bilangan 32-bit (FNV-1a). Untuk varian yang acak tapi tetap per tamu. */
export function stableHash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Bentuk pesan final per tamu (F-WAQ-05/06/07). Varian [[a|b|c]] dipilih dari `seed`
 * (ID tamu) sehingga berbeda antar tamu tapi selalu sama untuk tamu yang sama.
 */
export function renderMessage(text: string, vars: MessageVars, seed: string) {
  let i = 0;
  const withVariants = text.replace(VARIANT_RE, (_, body: string) => {
    const opts = body.split("|").map((x) => x.trim()).filter(Boolean);
    const pick = opts.length ? opts[stableHash(`${seed}:${i++}`) % opts.length] : "";
    return pick;
  });
  const filled = withVariants.replace(VAR_RE, (whole, k: string) => (VARIABLE_KEYS.has(k) ? vars[k as MessageVariable] ?? "" : whole));
  // Sapaan kosong tidak boleh menyisakan spasi ganda / spasi sebelum tanda baca.
  return filled
    .split("\n")
    .map((line) => line.replace(/[ \t]{2,}/g, " ").replace(/ ([,.!?;:])/g, "$1").replace(/^ +| +$/g, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Gabungan nama untuk pesan gabungan (F-WAQ-12): "A", "A dan B", "A, B, dan C". */
export function joinNames(names: string[]) {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} dan ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, dan ${names[names.length - 1]}`;
}

/** Link per tamu untuk pesan gabungan: satu baris per tamu. */
export function joinLinks(items: { name: string; link: string }[]) {
  if (items.length === 1) return items[0].link;
  return `\n${items.map((x) => `${x.name}: ${x.link}`).join("\n")}`;
}

/* ------------------------------------------------------------------ */
/* Link kirim (F-WAQ-13)                                              */
/* ------------------------------------------------------------------ */

export type SendMode = "web" | "mobile";
/** Nama jendela tunggal agar chat tidak menumpuk banyak tab (F-WAQ-14). */
export const WA_WINDOW_NAME = "digivit-wa";

export function buildSendLink(phone: string, text: string, mode: SendMode) {
  const encoded = encodeURIComponent(text);
  return mode === "web" ? `https://web.whatsapp.com/send?phone=${phone}&text=${encoded}` : `https://wa.me/${phone}?text=${encoded}`;
}

/* ------------------------------------------------------------------ */
/* Status kirim (5.2)                                                 */
/* ------------------------------------------------------------------ */

export const FAIL_REASONS: Record<FailReason, string> = {
  not_on_whatsapp: "Nomor tidak terdaftar di WhatsApp",
  wrong_number: "Nomor salah / milik orang lain",
  not_sent: "Pesan tidak terkirim",
  other: "Lainnya",
};

type RecipientState = Pick<BroadcastRecipient, "status">;

/** Transisi yang diizinkan (diagram 5.2). */
export function canTransition(from: RecipientState["status"], to: "pending" | "sent" | "failed" | "needs_fix", via: "confirm" | "resend" | "fix_phone" | "invalidate"): boolean {
  if (via === "confirm") return from === "pending" && (to === "sent" || to === "failed");
  if (via === "resend") return (from === "sent" || from === "failed") && to === "pending";
  if (via === "fix_phone") return (from === "needs_fix" || from === "failed" || from === "pending") && to === "pending";
  if (via === "invalidate") return (from === "pending" || from === "failed") && to === "needs_fix";
  return false;
}

/* ------------------------------------------------------------------ */
/* Aturan batas kirim (bagian 6)                                      */
/* ------------------------------------------------------------------ */

export const DEFAULT_RULES: SendRules = {
  batchSize: 40,
  delayMinSec: 10,
  delayJitterSec: 10,
  breakMinSec: 600,
  breakJitterSec: 300,
  dailyLimit: 250,
  failStreakLimit: 5,
  newAccount: false,
};

export const RULE_LIMITS = {
  batchSize: [30, 50],
  delayMinSec: [5, 120],
  delayJitterSec: [0, 60],
  breakMinSec: [300, 3600],
  breakJitterSec: [0, 1800],
  dailyLimit: [20, 1000],
  failStreakLimit: [2, 20],
} as const satisfies Record<Exclude<keyof SendRules, "newAccount">, readonly [number, number]>;

export function validateRules(r: SendRules): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const [k, [min, max]] of Object.entries(RULE_LIMITS)) {
    const v = r[k as keyof typeof RULE_LIMITS];
    if (!Number.isInteger(v) || v < min || v > max) errors[k] = `Harus bilangan bulat ${min} sampai ${max}.`;
  }
  return errors;
}

/** Akun baru/jarang dipakai: batas harian 100 dan batch 30 (tabel bagian 6). */
export function effectiveRules(r: SendRules): SendRules {
  return r.newAccount ? { ...r, batchSize: Math.min(r.batchSize, 30), dailyLimit: Math.min(r.dailyLimit, 100) } : r;
}

export const EMPTY_PACE: SendPace = { lastAt: null, nextAllowedAt: null, batchNo: 1, batchCount: 0, breakUntil: null, failStreak: 0, pausedAt: null };

/**
 * Terapkan satu konfirmasi operator ke ritme kirim. `rand` ∈ [0,1) untuk jeda/istirahat acak.
 * Terkirim mengisi batch; Gagal menambah hitungan gagal beruntun (jeda tetap berlaku).
 */
export function applyConfirmation(pace: SendPace, outcome: "sent" | "failed", rules: SendRules, now: Date, rand: () => number = Math.random): SendPace {
  const r = effectiveRules(rules);
  const t = now.getTime();
  const next: SendPace = { ...pace, lastAt: now.toISOString() };
  if (outcome === "sent") {
    next.batchCount = pace.batchCount + 1;
    next.failStreak = 0;
  } else {
    next.failStreak = pace.failStreak + 1;
  }
  let nextAllowed = t + (r.delayMinSec + rand() * r.delayJitterSec) * 1000;
  if (next.batchCount >= r.batchSize) {
    const breakUntil = t + (r.breakMinSec + rand() * r.breakJitterSec) * 1000;
    next.breakUntil = new Date(breakUntil).toISOString();
    next.batchNo = pace.batchNo + 1;
    next.batchCount = 0;
    nextAllowed = Math.max(nextAllowed, breakUntil);
  }
  next.nextAllowedAt = new Date(Math.round(nextAllowed)).toISOString();
  if (next.failStreak >= r.failStreakLimit && !next.pausedAt) next.pausedAt = now.toISOString();
  return next;
}

export type SendBlock =
  | { kind: "paused" }
  | { kind: "daily_limit"; limit: number }
  | { kind: "break"; until: string }
  | { kind: "delay"; until: string };

/** Boleh menekan Kirim sekarang? Urutan: dijeda > batas harian > istirahat > jeda. */
export function sendBlock(pace: SendPace, dailySent: number, rules: SendRules, now: Date, dailyUnlocked: boolean): SendBlock | null {
  const r = effectiveRules(rules);
  if (pace.pausedAt) return { kind: "paused" };
  if (!dailyUnlocked && dailySent >= r.dailyLimit) return { kind: "daily_limit", limit: r.dailyLimit };
  const t = now.getTime();
  if (pace.breakUntil && Date.parse(pace.breakUntil) > t) return { kind: "break", until: pace.breakUntil };
  if (pace.nextAllowedAt && Date.parse(pace.nextAllowedAt) > t) return { kind: "delay", until: pace.nextAllowedAt };
  return null;
}

/** Peringatan 80% batas harian. */
export function dailyWarning(dailySent: number, rules: SendRules) {
  const limit = effectiveRules(rules).dailyLimit;
  return dailySent >= Math.ceil(limit * 0.8) && dailySent < limit;
}

/** Perkiraan jumlah hari kirim untuk sisa antrian (acara besar > batas harian). */
export function estimateDays(pending: number, rules: SendRules) {
  return pending <= 0 ? 0 : Math.ceil(pending / effectiveRules(rules).dailyLimit);
}

/* ------------------------------------------------------------------ */
/* Sesi kirim (4.3)                                                   */
/* ------------------------------------------------------------------ */

export const SESSION_MAX_HOURS = 4;

const OFFSET_HOURS: Record<EventTimezone, number> = { "Asia/Jakarta": 7, "Asia/Makassar": 8, "Asia/Jayapura": 9 };
const localKey = (ms: number, tz: EventTimezone) => new Date(ms + OFFSET_HOURS[tz] * 3600_000).toISOString().slice(0, 10);
export const localHour = (ms: number, tz: EventTimezone) => new Date(ms + OFFSET_HOURS[tz] * 3600_000).getUTCHours();
/** Tanggal lokal (YYYY-MM-DD) untuk hitungan batas harian. */
export const localDay = (iso: string | Date, tz: EventTimezone) => localKey(typeof iso === "string" ? Date.parse(iso) : iso.getTime(), tz);

/** F-WAQ-33: sesi berjalan > 4 jam atau melewati tengah malam (waktu lokal acara). */
export function sessionOverdue(s: { status: string; startedAt: string | null }, now: Date, tz: EventTimezone) {
  if (s.status !== "running" || !s.startedAt) return false;
  const start = Date.parse(s.startedAt);
  return now.getTime() - start > SESSION_MAX_HOURS * 3600_000 || localKey(start, tz) !== localKey(now.getTime(), tz);
}

/** Daftar periksa akhir sesi wajib lengkap (F-WAQ-32). */
export function checklistComplete(c: { loggedOut: boolean; clientConfirmed: boolean; profileCleaned: boolean }) {
  return c.loggedOut && c.clientConfirmed && c.profileCleaned;
}

/** Saran jadwal kirim: H-14 s.d. H-7, pukul 08.00–20.00 waktu setempat. */
export function scheduleWarnings(now: Date, eventIso: string, tz: EventTimezone): string[] {
  const out: string[] = [];
  const h = localHour(now.getTime(), tz);
  if (h < 8 || h >= 20) out.push("Di luar jam kirim yang disarankan (08.00–20.00 waktu setempat). Pesan malam hari lebih mudah dilaporkan sebagai spam.");
  const days = Math.round((Date.parse(`${localKey(Date.parse(eventIso), tz)}T00:00:00Z`) - Date.parse(`${localKey(now.getTime(), tz)}T00:00:00Z`)) / 86_400_000);
  if (days > 14) out.push(`Acara masih H-${days}. Jadwal kirim yang disarankan H-14 sampai H-7.`);
  else if (days < 7 && days >= 0) out.push(`Acara sudah H-${days}. Kirim secepatnya agar tamu sempat merespons.`);
  return out;
}

/* ------------------------------------------------------------------ */
/* Urutan & nomor ganda                                               */
/* ------------------------------------------------------------------ */

/** Urutan bawaan: kategori prioritas dulu (urutan kategori acara), lalu nama; perlu perbaikan di akhir. */
export function queueOrder<T extends { status: string; categoryIndex: number; name: string }>(rows: T[]) {
  const rank = (s: string) => (s === "needs_fix" ? 1 : 0);
  return [...rows].sort((a, z) => rank(a.status) - rank(z.status) || a.categoryIndex - z.categoryIndex || a.name.localeCompare(z.name, "id"));
}

/** Kelompok nomor yang dipakai lebih dari satu baris (F-WAQ-12). */
export function duplicatePhoneGroups(rows: { id: string; phone: string | null }[]) {
  const m = new Map<string, string[]>();
  for (const r of rows) if (r.phone) m.set(r.phone, [...(m.get(r.phone) ?? []), r.id]);
  return new Map([...m].filter(([, ids]) => ids.length > 1));
}

/**
 * Kuota harian nomor klien (keputusan founder 2026-12-05: dihitung per klien, kiriman tim dan
 * kiriman klien sendiri digabung). `shortfall` = tamu Belum yang tidak muat di sisa kuota hari ini.
 */
export function dailyQuota(dailySent: number, rules: SendRules, unlocked: boolean, pending: number) {
  const limit = effectiveRules(rules).dailyLimit;
  const remaining = unlocked ? null : Math.max(0, limit - dailySent);
  return {
    limit,
    used: dailySent,
    remaining,
    unlocked,
    shortfall: remaining === null ? 0 : Math.max(0, pending - remaining),
    percent: limit > 0 ? Math.min(100, Math.round((dailySent / limit) * 100)) : 0,
  };
}

/* ======================= Klausul 7.4 (persetujuan klien) ======================= */

export const WA_CLAUSE_VIA: Record<WaClauseVia, string> = { whatsapp: "WhatsApp", in_person: "Tatap muka", other: "Lainnya" };

export type WaClauseState =
  | { kind: "portal"; at: string }
  | { kind: "recorded"; record: WaClauseRecord }
  | { kind: "none" };

/** Status persetujuan klausul: dari portal, dicatat admin, atau belum ada catatan (pesanan lama). */
export function waClauseState(o: Pick<Order, "waClauseAcceptedAt" | "waClauseRecord">): WaClauseState {
  if (o.waClauseAcceptedAt) return { kind: "portal", at: o.waClauseAcceptedAt };
  if (o.waClauseRecord) return { kind: "recorded", record: o.waClauseRecord };
  return { kind: "none" };
}

/** Validasi catatan persetujuan di luar portal. `todayKey` = tanggal hari ini (YYYY-MM-DD) di zona acara. */
export function validateClauseRecord(input: { via: string; agreedOn: string; note: string }, todayKey: string): Record<string, string> {
  const e: Record<string, string> = {};
  if (!(input.via in WA_CLAUSE_VIA)) e.via = "Pilih cara persetujuan.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.agreedOn) || Number.isNaN(Date.parse(`${input.agreedOn}T00:00:00Z`))) e.agreedOn = "Isi tanggal persetujuan.";
  else if (input.agreedOn > todayKey) e.agreedOn = "Tanggal tidak boleh setelah hari ini.";
  if (input.note.trim().length < 5) e.note = "Catatan wajib diisi (minimal 5 karakter).";
  else if (input.note.trim().length > 500) e.note = "Catatan maksimal 500 karakter.";
  return e;
}
