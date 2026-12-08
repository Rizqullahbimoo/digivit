import "server-only";
import { fileResponse, SIGNED_URL_TTL } from "@/lib/storage/files";
import { MUSIC_TITLE_MAX, titleFromFileName, type AudioKind } from "@/lib/domain/audio";
import { db } from "./mock-db";
import { audit, newId, now } from "./mutations";
import { stageFile } from "./unit-files";

/**
 * Musik latar unggahan admin per acara (keputusan founder 2026-12-06: dipakai bila klien
 * meminta musik; admin yang memasukkan file; SATU file per acara, diputar berulang).
 * Unggahan baru MENGGANTI file lama (undangan yang memakai file lama ikut pindah ke file baru).
 * Isi file di bucket privat `invitation-music` (DEMO: memori), lihat lib/storage/files.ts.
 */
type Result<T = undefined> = { ok: true; data?: T } | { ok: false; reason: string };

export function listEventMusic(eventId: string) {
  return db()
    .invitationMusic.filter((f) => f.eventId === eventId)
    .map(({ id, title, mime, size, createdAt, uploadedBy }) => ({ id, title, mime, size, createdAt, uploadedBy }));
}

export function addEventMusic(eventId: string, input: { title: string; fileName: string; kind: AudioKind; bytes: Uint8Array }, adminName: string): Result<{ id: string; title: string }> {
  const d = db();
  if (!d.events.some((e) => e.id === eventId)) return { ok: false, reason: "Acara tidak ditemukan." };
  const title = (input.title.trim() || titleFromFileName(input.fileName)).slice(0, MUSIC_TITLE_MAX);
  const file = { id: newId("mus"), eventId, title, mime: input.kind.mime, size: input.bytes.byteLength, storagePath: stageFile("invitation-music", eventId, input.bytes, input.kind.mime), uploadedBy: adminName, createdAt: now() };
  const old = d.invitationMusic.filter((f) => f.eventId === eventId);
  d.invitationMusic = [...d.invitationMusic.filter((f) => f.eventId !== eventId), file];
  const inv = d.invitations.find((i) => i.eventId === eventId);
  if (inv && old.some((f) => f.id === inv.content.musicId)) inv.content.musicId = file.id;
  audit({ eventId, actor: adminName, action: "invitation_music_uploaded", summary: old.length ? `Musik latar diganti: ${old.map((f) => f.title).join(", ")} → ${title}.` : `Musik latar diunggah: ${title}.` });
  return { ok: true, data: { id: file.id, title } };
}

/** Hapus file; bila sedang dipakai undangan, undangan kembali tanpa musik. */
export function removeEventMusic(eventId: string, musicId: string, adminName: string): Result {
  const d = db();
  const f = d.invitationMusic.find((x) => x.id === musicId && x.eventId === eventId);
  if (!f) return { ok: false, reason: "File musik tidak ditemukan." };
  d.invitationMusic = d.invitationMusic.filter((x) => x.id !== musicId);
  const inv = d.invitations.find((i) => i.eventId === eventId);
  if (inv?.content.musicId === musicId) inv.content.musicId = null;
  audit({ eventId, actor: adminName, action: "invitation_music_removed", summary: `Musik latar dihapus: ${f.title}.` });
  return { ok: true };
}

export function musicFileForAdmin(musicId: string) {
  return db().invitationMusic.find((f) => f.id === musicId) ?? null;
}

/** Publik: hanya musik yang dipakai undangan TERBIT dengan slug ini. */
export function musicFileForPublic(slug: string, musicId: string) {
  const d = db();
  const inv = d.invitations.find((i) => i.slug === slug && i.status === "published");
  if (!inv || inv.content.musicId !== musicId) return null;
  return d.invitationMusic.find((f) => f.id === musicId && f.eventId === inv.eventId) ?? null;
}

/** Klien: musik acara miliknya (pratinjau undangan). */
export function musicFileForClient(clientId: string, musicId: string) {
  const d = db();
  const f = d.invitationMusic.find((x) => x.id === musicId);
  if (!f) return null;
  const ev = d.events.find((e) => e.id === f.eventId);
  const order = ev?.orderId ? d.orders.find((o) => o.id === ev.orderId) : null;
  return order?.clientId === clientId ? f : null;
}

/** Judul file (tanpa isi) untuk menyusun tampilan undangan. */
export function musicMeta(musicId: string | null) {
  if (!musicId) return null;
  const f = db().invitationMusic.find((x) => x.id === musicId);
  return f ? { id: f.id, title: f.title } : null;
}

/** Respons musik (route sudah memeriksa akses): signed URL berumur pendek / isi file DEMO. */
export function audioResponse(f: { mime: string; storagePath: string }, cache: string) {
  return fileResponse({ bucket: "invitation-music", path: f.storagePath, mime: f.mime }, { ttl: SIGNED_URL_TTL.music, cache, noindex: true });
}
