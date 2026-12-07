"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { getClientSession } from "@/lib/client-session";
import * as sq from "@/lib/data/send-queue";
import { adminUnit, serviceUnit } from "@/lib/data/unit";
import { RULE_LIMITS, SALUTATIONS } from "@/lib/domain/send-queue";
import type { ActionResult, FailReason } from "@/lib/domain/types";

/**
 * Server action Antrian Kirim WhatsApp (Tahap 4b). Pola sama dengan lib/actions/admin.ts:
 * sesi → Zod → lib/data/send-queue.ts (aturan & kepemilikan) → refresh.
 * Status kirim hanya berubah dari konfirmasi manusia; tidak ada pengiriman otomatis.
 */
type Res<T = undefined> = ActionResult<T>;
type DataResult<T> = { ok: true; data?: T } | { ok: false; reason: string; fieldErrors?: Record<string, string> };

function done<T>(r: DataResult<T>, message: string, doRefresh = true): Res<T> {
  if (!r.ok) return { ok: false, message: r.reason, fieldErrors: r.fieldErrors };
  if (doRefresh) refresh();
  return { ok: true, message, data: r.data };
}

function invalid(error: z.ZodError): Res<never> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
  return { ok: false, message: "Periksa kembali isian yang ditandai.", fieldErrors };
}

const id = z.string().min(1).max(80);
const ids = z.array(id).min(1).max(5000);
const tabId = z.string().min(4).max(40);
const text = z.string().max(5000);
const reason = z.string().max(500);
const FAIL = ["not_on_whatsapp", "wrong_number", "not_sent", "other"] as const satisfies readonly FailReason[];
const outcome = z.enum(["sent", "failed"]);
const salutation = z.union([z.enum(SALUTATIONS), z.literal("")]);

const SESSION_ENDED: Res<never> = { ok: false, message: "Sesi Anda berakhir. Silakan masuk lagi." };
const me = getClientSession;

/* ================================ Admin ================================ */

export async function saveTemplateAction(input: { id?: string; title: string; body: string; active: boolean }) {
  const admin = await requireAdmin();
  const p = z.object({ id: id.optional(), title: z.string().max(80), body: text, active: z.boolean() }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.saveMessageTemplate(p.data, admin.name)), "Teks bawaan disimpan.");
}

export async function reviewWaTextAction(input: { orderId: string; decision: "approve" | "request_changes"; note: string; text: string | null }) {
  const admin = await requireAdmin();
  const p = z.object({ orderId: id, decision: z.enum(["approve", "request_changes"]), note: reason, text: text.nullable() }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.reviewWaText(p.data.orderId, p.data.decision, p.data.note, p.data.text, admin.name)), p.data.decision === "approve" ? "Teks disetujui dan dikunci." : "Permintaan perubahan dikirim ke klien.");
}

export async function editLockedTextAction(input: { eventId: string; kind: "invitation" | "reminder"; text: string; reason: string }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, kind: z.enum(["invitation", "reminder"]), text, reason }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.editLockedText(p.data.eventId, p.data.kind, p.data.text, p.data.reason, admin.name)), "Teks diubah. Berlaku untuk pesan yang belum terkirim.");
}

export async function createQueueAction(input: { eventId: string; selection: sq.QueueSelection; salutationByCategory: Record<string, string> }) {
  const admin = await requireAdmin();
  const p = z
    .object({
      eventId: id,
      selection: z.discriminatedUnion("mode", [z.object({ mode: z.literal("all") }), z.object({ mode: z.literal("categories"), categoryIds: ids }), z.object({ mode: z.literal("guests"), guestIds: ids })]),
      salutationByCategory: z.record(id, salutation),
    })
    .safeParse(input);
  if (!p.success) return invalid(p.error);
  const r = await adminUnit(admin, () => sq.createOrExtendQueue(p.data.eventId, p.data.selection, p.data.salutationByCategory, admin.name));
  return done(r, r.ok ? `${r.data!.added} tamu masuk antrian${r.data!.needsFix ? `, ${r.data!.needsFix} perlu perbaikan nomor` : ""}.` : "");
}

export async function updateRulesAction(input: { eventId: string; rules: unknown }) {
  const admin = await requireAdmin();
  const L = RULE_LIMITS;
  const n = (k: keyof typeof RULE_LIMITS) => z.number().int().min(L[k][0]).max(L[k][1]);
  const p = z
    .object({
      eventId: id,
      rules: z.object({ batchSize: n("batchSize"), delayMinSec: n("delayMinSec"), delayJitterSec: n("delayJitterSec"), breakMinSec: n("breakMinSec"), breakJitterSec: n("breakJitterSec"), dailyLimit: n("dailyLimit"), failStreakLimit: n("failStreakLimit"), newAccount: z.boolean() }),
    })
    .safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.updateRules(p.data.eventId, p.data.rules, admin.name)), "Aturan kirim disimpan.");
}

/** Kirim: TIDAK refresh agar tab WhatsApp yang sudah dibuka tidak terganggu; polling papan memperbarui. */
export async function claimAction(input: { eventId: string; recipientId: string; tabId: string; mode: "web" | "mobile" }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, recipientId: id, tabId, mode: z.enum(["web", "mobile"]) }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.claimForTeam(p.data.eventId, p.data.recipientId, admin.name, p.data.tabId, p.data.mode)), "Chat WhatsApp dibuka. Tekan kirim di WhatsApp, lalu konfirmasi.", false);
}

export async function confirmAction(input: { eventId: string; recipientId: string; tabId: string; outcome: "sent" | "failed"; reason: FailReason | null; note: string }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, recipientId: id, tabId, outcome, reason: z.enum(FAIL).nullable(), note: reason }).safeParse(input);
  if (!p.success) return invalid(p.error);
  const r = await adminUnit(admin, () => sq.confirmForTeam(p.data.eventId, p.data.recipientId, p.data.outcome, p.data.reason, p.data.note, admin.name, p.data.tabId));
  return done(r, r.ok && r.data?.paused ? "Sesi dijeda: gagal beruntun. Periksa sebelum melanjutkan." : p.data.outcome === "sent" ? "Ditandai Terkirim." : "Ditandai Gagal.");
}

export async function resumeSessionAction(input: { eventId: string; note: string }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, note: reason }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.resumeSession(p.data.eventId, p.data.note, admin.name)), "Sesi dilanjutkan.");
}

export async function unlockDailyAction(input: { eventId: string; reason: string }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, reason }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.unlockDailyLimit(p.data.eventId, p.data.reason, admin.name)), "Batas harian dibuka untuk hari ini (tercatat).");
}

export async function scheduleSessionAction(input: { eventId: string; scheduledAt: string; deviceLabel: string }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, scheduledAt: z.iso.datetime(), deviceLabel: z.string().max(60) }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.scheduleSession(p.data.eventId, p.data.scheduledAt, p.data.deviceLabel, admin.name)), "Sesi dijadwalkan.");
}

export async function startSessionAction(input: { eventId: string; deviceLabel: string; linkedConfirmed: boolean }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, deviceLabel: z.string().max(60), linkedConfirmed: z.literal(true, { error: "Pastikan WhatsApp klien sudah tertaut." }) }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.startSession(p.data.eventId, p.data.deviceLabel, admin.name)), "Sesi kirim dimulai.");
}

export async function endSessionAction(input: { eventId: string; loggedOut: boolean; clientConfirmed: boolean; profileCleaned: boolean }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, loggedOut: z.boolean(), clientConfirmed: z.boolean(), profileCleaned: z.boolean() }).safeParse(input);
  if (!p.success) return invalid(p.error);
  const { eventId, ...checklist } = p.data;
  return done(await adminUnit(admin, () => sq.endSession(eventId, checklist, admin.name)), "Sesi diakhiri. Logout WhatsApp Web tercatat.");
}

export async function resendAction(input: { eventId: string; recipientIds: string[]; kind: "invitation" | "reminder" }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, recipientIds: ids, kind: z.enum(["invitation", "reminder"]) }).safeParse(input);
  if (!p.success) return invalid(p.error);
  const r = await adminUnit(admin, () => sq.resendRecipients(p.data.eventId, p.data.recipientIds, p.data.kind, admin.name));
  return done(r, r.ok ? `${r.data!.count} tamu masuk lagi ke antrian.` : "");
}

export async function correctPhoneAction(input: { eventId: string; recipientId: string; phone: string }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, recipientId: id, phone: z.string().max(30) }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.correctPhone(p.data.eventId, p.data.recipientId, p.data.phone, admin.name)), "Nomor dikoreksi. Tamu masuk lagi ke antrian.");
}

export async function requestCorrectionAction(input: { eventId: string; recipientIds: string[] }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, recipientIds: ids }).safeParse(input);
  if (!p.success) return invalid(p.error);
  const r = await adminUnit(admin, () => sq.requestCorrection(p.data.eventId, p.data.recipientIds, admin.name));
  return done(r, r.ok ? `Klien diminta mengoreksi ${r.data!.count} nomor.` : "");
}

export async function setSalutationAction(input: { eventId: string; recipientId: string; salutation: string }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, recipientId: id, salutation }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.setSalutation(p.data.eventId, p.data.recipientId, p.data.salutation || null)), "Sapaan disimpan.");
}

export async function mergeAction(input: { eventId: string; recipientIds: string[] }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, recipientIds: ids }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.mergeRecipients(p.data.eventId, p.data.recipientIds, admin.name)), "Digabung menjadi satu pesan.");
}

export async function splitAction(input: { eventId: string; recipientId: string }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, recipientId: id }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.splitRecipient(p.data.eventId, p.data.recipientId, admin.name)), "Pesan gabungan dipisah.");
}

export async function assignAction(input: { eventId: string; recipientIds: string[] | "all_unsent"; to: "team" | "client" }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, recipientIds: z.union([ids, z.literal("all_unsent")]), to: z.enum(["team", "client"]) }).safeParse(input);
  if (!p.success) return invalid(p.error);
  const r = await adminUnit(admin, () => sq.assignRecipients(p.data.eventId, p.data.recipientIds, p.data.to, admin.name));
  return done(r, r.ok ? `${r.data!.count} tamu dipindahkan ke ${p.data.to === "client" ? "klien" : "tim"}.` : "");
}

export async function markDistributedAction(input: { eventId: string }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.markDistributed(p.data.eventId, admin.name)), "Pesanan ditandai Disebar.");
}

export async function setNoticeOpeningAction(input: { eventId: string; opening: string }) {
  const admin = await requireAdmin();
  const p = z.object({ eventId: id, opening: z.enum(["neutral", "islami", "formal"]) }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.setNoticeOpening(p.data.eventId, p.data.opening, admin.name)), "Pembuka pemberitahuan awal disimpan.");
}

export async function recordWaClauseAction(input: { orderId: string; via: string; agreedOn: string; note: string }) {
  const admin = await requireAdmin();
  const p = z
    .object({
      orderId: id,
      via: z.enum(["whatsapp", "in_person", "other"], { error: "Pilih cara persetujuan." }),
      agreedOn: z.string().max(10),
      note: z.string().max(500, "Catatan maksimal 500 karakter."),
    })
    .safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await adminUnit(admin, () => sq.recordWaClause(p.data.orderId, { via: p.data.via, agreedOn: p.data.agreedOn, note: p.data.note }, admin.name)), "Persetujuan klausul dicatat.");
}

/* ================================ Klien ================================ */

export async function clientSaveWaTextAction(input: { orderId: string; templateId: string | null; text: string; submit: boolean }): Promise<Res> {
  const c = await me();
  if (!c) return SESSION_ENDED;
  const p = z.object({ orderId: id, templateId: id.nullable(), text, submit: z.boolean() }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await serviceUnit(() => sq.clientSaveWaText(c.id, p.data.orderId, p.data)), p.data.submit ? "Teks dikirim ke admin untuk disetujui." : "Draf teks disimpan.");
}

export async function clientClaimAction(input: { orderId: string; recipientId: string; tabId: string }) {
  const c = await me();
  if (!c) return SESSION_ENDED;
  const p = z.object({ orderId: id, recipientId: id, tabId }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await serviceUnit(() => sq.claimForClient(c.id, p.data.orderId, p.data.recipientId, p.data.tabId)), "WhatsApp dibuka. Tekan kirim, lalu kembali untuk konfirmasi.", false);
}

export async function clientConfirmAction(input: { orderId: string; recipientId: string; tabId: string; outcome: "sent" | "failed"; reason: FailReason | null; note: string }) {
  const c = await me();
  if (!c) return SESSION_ENDED;
  const p = z.object({ orderId: id, recipientId: id, tabId, outcome, reason: z.enum(FAIL).nullable(), note: reason }).safeParse(input);
  if (!p.success) return invalid(p.error);
  const r = await serviceUnit(() => sq.confirmForClient(c.id, p.data.orderId, p.data.recipientId, p.data.outcome, p.data.reason, p.data.note, p.data.tabId));
  return done(r, r.ok && r.data?.paused ? "Pengiriman dijeda: beberapa pesan gagal berturut-turut." : p.data.outcome === "sent" ? "Ditandai Terkirim." : "Ditandai Gagal.");
}

export async function clientResumeAction(input: { orderId: string }) {
  const c = await me();
  if (!c) return SESSION_ENDED;
  const p = z.object({ orderId: id }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await serviceUnit(() => sq.clientResume(c.id, p.data.orderId)), "Pengiriman dilanjutkan.");
}

export async function clientCorrectPhoneAction(input: { orderId: string; recipientId: string; phone: string }) {
  const c = await me();
  if (!c) return SESSION_ENDED;
  const p = z.object({ orderId: id, recipientId: id, phone: z.string().max(30) }).safeParse(input);
  if (!p.success) return invalid(p.error);
  return done(await serviceUnit(() => sq.clientCorrectPhone(c.id, p.data.orderId, p.data.recipientId, p.data.phone)), "Nomor diperbarui. Tim kami akan mengirim ulang.");
}
