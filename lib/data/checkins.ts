import "server-only";
import { checkinTime, evaluateScan, resolveIncomingCheckin } from "@/lib/domain/checkin";
import { normalizePhone } from "@/lib/domain/phone";
import type { Checkin, DigivitEvent, Guest, UsherAccess } from "@/lib/domain/types";
import { walkinFieldErrors, walkinSchema, type WalkinDraft } from "@/lib/domain/walkin";
import type { GuestSummary, ManifestGuest, SyncOp, SyncResult, UsherManifest } from "@/lib/usher/protocol";
import { db } from "./mock-db";
import { audit, insertGuest, newId, now } from "./mutations";

/**
 * Check-in & walk-in di basis data DEMO (PRD M4, M5, 9.4). Aturan ada di lib/domain/checkin.ts;
 * di sini penerapannya. Di produksi: RPC Supabase dengan unique partial index
 * "satu check-in valid per tamu" dan unique index pada client_ref (idempoten).
 */

export const SELF_WALKIN_LABEL = "Form walk-in mandiri";

export function findUsherByToken(token: string) {
  const d = db();
  const usher = d.ushers.find((u) => u.token === token);
  if (!usher) return null;
  const event = d.events.find((e) => e.id === usher.eventId);
  return event ? { usher, event } : null;
}

export function findEventByWalkinToken(token: string) {
  return db().events.find((e) => e.walkinToken === token) ?? null;
}

function byLabel(c: Checkin) {
  if (!c.usherAccessId) return c.method === "walkin_form" ? SELF_WALKIN_LABEL : "Admin";
  return db().ushers.find((u) => u.id === c.usherAccessId)?.label ?? "Usher";
}

function validCheckinOf(guestId: string) {
  return db().checkins.find((c) => c.guestId === guestId && c.status === "valid") ?? null;
}

function summary(g: Guest): GuestSummary {
  const d = db();
  const cat = g.categoryId ? d.categories.find((c) => c.id === g.categoryId) : null;
  const rsvp = d.rsvps.find((r) => r.guestId === g.id);
  return {
    id: g.id,
    code: g.code,
    name: g.name,
    institution: g.institution,
    category: cat ? { name: cat.name, color: cat.color } : null,
    maxCompanions: g.maxCompanions,
    rsvpCompanions: rsvp?.status === "attending" ? rsvp.companions : null,
  };
}

/** Data minimal untuk perangkat usher: tanpa nomor HP/email. */
export function buildManifest(usher: UsherAccess, event: DigivitEvent): UsherManifest {
  const d = db();
  const guests: ManifestGuest[] = d.guests
    .filter((g) => g.eventId === event.id)
    .map((g) => {
      const c = validCheckinOf(g.id);
      return { ...summary(g), source: g.source, checkin: c ? { at: c.checkedInAt, by: byLabel(c), offline: c.wasOffline } : null };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "id"));
  return {
    version: 1,
    generatedAt: now(),
    usher: { label: usher.label, validUntil: usher.validUntil },
    event: { id: event.id, name: event.name, startsAt: event.startsAt, timezone: event.timezone, venueName: event.venueName, settings: event.settings },
    guests,
  };
}

/** Pencarian nomor HP hanya di server; hasilnya kode tamu saja (nomor tidak dikirim ke perangkat). */
export function searchCodesByPhone(eventId: string, digits: string) {
  const tail = digits.replace(/\D/g, "").replace(/^(62|0)/, "");
  if (tail.length < 4) return [];
  return db()
    .guests.filter((g) => g.eventId === eventId && (g.phone ?? "").includes(tail))
    .slice(0, 20)
    .map((g) => g.code);
}

type Actor = { usher: UsherAccess | null; deviceId: string };

function insertCheckin(event: DigivitEvent, guest: Guest, p: { at: string; offline: boolean; method: Checkin["method"]; actor: Actor; ref: string; companions: number | null; status: Checkin["status"] }): Checkin {
  const c: Checkin = {
    id: newId("chk"),
    eventId: event.id,
    guestId: guest.id,
    usherAccessId: p.actor.usher?.id ?? null,
    checkedInAt: p.at,
    recordedAt: now(),
    method: p.method,
    companionsPresent: p.companions === null ? null : Math.max(0, Math.min(guest.maxCompanions, Math.round(p.companions))),
    deviceId: p.actor.deviceId.slice(0, 64),
    wasOffline: p.offline,
    status: p.status,
    cancelledBy: null,
    cancelledAt: null,
    clientRef: p.ref,
  };
  db().checkins.push(c);
  return c;
}

function applyScan(event: DigivitEvent, op: Extract<SyncOp, { kind: "scan" }>, actor: Actor, serverNow: Date): SyncResult {
  const d = db();
  const again = d.checkins.find((c) => c.clientRef === op.ref && c.eventId === event.id);
  if (again) {
    // Sinkron ulang antrean yang sama: kembalikan hasil yang sudah tercatat (idempoten).
    const g = d.guests.find((x) => x.id === again.guestId)!;
    const first = again.status === "duplicate" ? validCheckinOf(g.id) : null;
    return { ref: op.ref, ok: true, kind: "scan", outcome: again.status === "duplicate" ? "duplicate" : "valid", guest: summary(g), at: again.checkedInAt, first: first ? { at: first.checkedInAt, by: byLabel(first) } : null };
  }
  const guest = d.guests.find((g) => g.code === op.code);
  const current = guest ? validCheckinOf(guest.id) : null;
  if (evaluateScan(guest, event.id, current) === "unknown" || !guest) {
    // Jangan bocorkan apakah kode milik acara lain.
    return { ref: op.ref, ok: true, kind: "scan", outcome: "unknown", guest: null, at: null, first: null };
  }
  const at = checkinTime({ checkedInAt: op.at, wasOffline: op.offline }, serverNow);
  const decision = resolveIncomingCheckin(current, { checkedInAt: at, wasOffline: op.offline });
  if (decision === "duplicate") {
    insertCheckin(event, guest, { at, offline: op.offline, method: op.method, actor, ref: op.ref, companions: null, status: "duplicate" });
    return { ref: op.ref, ok: true, kind: "scan", outcome: "duplicate", guest: summary(guest), at, first: { at: current!.checkedInAt, by: byLabel(current!) } };
  }
  if (decision === "replace" && current) {
    current.status = "duplicate";
    audit({ eventId: event.id, actor: "Sistem", action: "checkin_conflict", summary: `Check-in "${guest.name}" dari dua perangkat; jam paling awal (offline) dipakai.` });
  }
  insertCheckin(event, guest, { at, offline: op.offline, method: op.method, actor, ref: op.ref, companions: op.companions, status: "valid" });
  return { ref: op.ref, ok: true, kind: "scan", outcome: "valid", guest: summary(guest), at, first: null };
}

function applyCompanions(event: DigivitEvent, op: Extract<SyncOp, { kind: "companions" }>): SyncResult {
  const d = db();
  const c = d.checkins.find((x) => x.clientRef === op.checkinRef && x.eventId === event.id);
  if (!c) return { ref: op.ref, ok: false, message: "Check-in belum tercatat di server.", retry: true };
  const g = d.guests.find((x) => x.id === c.guestId)!;
  c.companionsPresent = Math.max(0, Math.min(g.maxCompanions, Math.round(op.count)));
  return { ref: op.ref, ok: true, kind: "companions" };
}

export type WalkinResult = { ok: true; guest: Guest; checkin: Checkin } | { ok: false; message: string; fieldErrors?: Record<string, string> };

/** Walk-in oleh usher atau form mandiri (PRD US-U03, M5). Idempoten lewat ref. */
// PERBAIKAN TERTUNDA (docs/Perbaikan-Tertunda.md no. 1): walk-in belum dicocokkan dengan tamu undangan
// lewat HP/email, sehingga tamu undangan yang mengisi form walk-in bisa terhitung dua kali.
export function recordWalkin(event: DigivitEvent, input: WalkinDraft, p: { ref: string; at: string; offline: boolean; actor: Actor; serverNow: Date }): WalkinResult {
  const d = db();
  const again = d.checkins.find((c) => c.clientRef === p.ref && c.eventId === event.id);
  if (again) return { ok: true, guest: d.guests.find((g) => g.id === again.guestId)!, checkin: again };

  const parsed = walkinSchema({ photoRequired: event.settings.walkinPhotoRequired }).safeParse(input);
  if (!parsed.success) return { ok: false, message: "Periksa kembali isian yang ditandai.", fieldErrors: walkinFieldErrors(parsed.error) };
  const v = parsed.data;
  const at = checkinTime({ checkedInAt: p.at, wasOffline: p.offline }, p.serverNow);

  const guest = insertGuest(
    event.id,
    { name: v.name, institution: v.institution || null, phone: normalizePhone(v.phone), email: v.email || null, categoryId: null, maxCompanions: 0, notes: null },
    "walkin",
  );
  guest.consentAt = at;
  // Tamu walk-in tidak punya RSVP.
  d.rsvps = d.rsvps.filter((r) => r.guestId !== guest.id);
  if (v.photo) {
    const comma = v.photo.indexOf(",");
    const photo = { id: newId("foto"), guestId: guest.id, mime: v.photo.slice(5, v.photo.indexOf(";")), dataBase64: v.photo.slice(comma + 1), createdAt: now() };
    d.photos.push(photo);
    guest.photoId = photo.id;
  }
  const checkin = insertCheckin(event, guest, { at, offline: p.offline, method: "walkin_form", actor: p.actor, ref: p.ref, companions: null, status: "valid" });
  audit({ eventId: event.id, actor: p.actor.usher?.label ?? SELF_WALKIN_LABEL, action: "walkin_recorded", summary: `Walk-in "${guest.name}" tercatat${p.offline ? " (offline)" : ""}.` });
  return { ok: true, guest, checkin };
}

/** Menerapkan satu batch antrean perangkat usher. Setiap op berdiri sendiri; urutan dipertahankan. */
export function applySyncOps(usher: UsherAccess, event: DigivitEvent, ops: SyncOp[], serverNow = new Date()): SyncResult[] {
  return ops.map((op): SyncResult => {
    const actor: Actor = { usher, deviceId: op.deviceId || "tanpa-id" };
    try {
      if (op.kind === "scan") return applyScan(event, op, actor, serverNow);
      if (op.kind === "companions") return applyCompanions(event, op);
      const r = recordWalkin(event, op.data, { ref: op.ref, at: op.at, offline: op.offline, actor, serverNow });
      if (!r.ok) return { ref: op.ref, ok: false, message: r.message, fieldErrors: r.fieldErrors, retry: false };
      return { ref: op.ref, ok: true, kind: "walkin", guest: summary(r.guest), at: r.checkin.checkedInAt };
    } catch {
      return { ref: op.ref, ok: false, message: "Gagal diproses server.", retry: true };
    }
  });
}
