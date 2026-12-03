"use client";

import { CalendarClock, Eye, EyeOff, ImageOff, MapPin, Plus, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge, InvitationStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { notify } from "@/components/ui/toast";
import { saveInvitation, setInvitationPublished, type InvitationFormValues } from "@/lib/actions/admin";
import type { InvitationTemplate, TemplateId } from "@/lib/domain/types";
import type { EventTimezone } from "@/lib/format";
import type { InvitationStatus, OrderStatus } from "@/lib/status";
import { cn } from "@/lib/utils";
import { ActionDialog } from "./action-dialog";

type Session = { id: string; name: string; startsAtLocal: string; place: string };
type V = {
  templateId: TemplateId;
  paletteId: string;
  title: string;
  hosts: string;
  greeting: string;
  extraInfo: string;
  rsvpDeadlineLocal: string;
  sessions: Session[];
};

const TZ = { "Asia/Jakarta": "WIB", "Asia/Makassar": "WITA", "Asia/Jayapura": "WIT" } as const;

/** "2026-12-19T10:00" → "Sabtu, 19 Desember 2026 · 10.00 WIB" tanpa konversi zona (nilai sudah lokal acara). */
function localLabel(v: string, tz: EventTimezone) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return "Waktu belum diisi";
  const d = new Date(`${v}:00Z`);
  const date = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);
  return `${date} · ${v.slice(11, 16).replace(":", ".")} ${TZ[tz]}`;
}

export function InvitationEditor({
  eventId,
  timezone,
  templates,
  status,
  requestedTemplateId,
  orderStatus,
  sampleGuest,
  venue,
  initial,
}: {
  eventId: string;
  timezone: EventTimezone;
  templates: InvitationTemplate[];
  status: InvitationStatus;
  requestedTemplateId: TemplateId | null;
  orderStatus: OrderStatus | null;
  sampleGuest: string;
  venue: { name: string; address: string; mapUrl: string };
  initial: V;
}) {
  const [v, setV] = useState<V>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(v) !== saved;
  const tpl = templates.find((t) => t.id === v.templateId) ?? templates[0];
  const palette = tpl.palettes.find((p) => p.id === v.paletteId) ?? tpl.palettes[0];
  const set = <K extends keyof V>(k: K, val: V[K]) => setV((s) => ({ ...s, [k]: val }));
  const setSession = (i: number, patch: Partial<Session>) => setV((s) => ({ ...s, sessions: s.sessions.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));

  async function save() {
    setBusy(true);
    const payload: InvitationFormValues = { ...v, timezone };
    const res = await saveInvitation(eventId, payload);
    setBusy(false);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      notify.error(res.message);
      return false;
    }
    setErrors({});
    setSaved(JSON.stringify(v));
    notify.success(res.message);
    return true;
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-6">
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle>Status</CardTitle>
              <CardDescription>Terbitkan setelah isi lengkap. Untuk pesanan portal, kirim pratinjau ke klien dari halaman pesanan.</CardDescription>
            </div>
            <InvitationStatusBadge status={status} />
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button onClick={save} loading={busy} loadingText="Menyimpan…" disabled={!dirty}>
              <Save />
              Simpan Isi
            </Button>
            {status === "draft" ? (
              <ActionDialog
                trigger={<Button variant="secondary" disabled={dirty}><Eye />Terbitkan</Button>}
                title="Terbitkan undangan?"
                description="Undangan bisa dibuka tamu lewat link pribadi. Isi masih bisa diubah setelah terbit."
                confirmLabel="Terbitkan"
                onSubmit={() => setInvitationPublished(eventId, true)}
              />
            ) : (
              <ActionDialog
                trigger={<Button variant="secondary" disabled={dirty}><EyeOff />Kembalikan ke Draf</Button>}
                title="Kembalikan undangan ke draf?"
                description="Tamu yang membuka link akan melihat pesan bahwa undangan belum tersedia."
                confirmLabel="Kembalikan ke Draf"
                confirmVariant="danger"
                onSubmit={() => setInvitationPublished(eventId, false)}
              />
            )}
            {dirty ? <p className="w-full text-caption text-warning-fg">Ada perubahan yang belum disimpan.</p> : null}
            {orderStatus === "ready_to_send" || orderStatus === "sent" ? (
              <p className="w-full text-caption text-fg-muted">Klien sudah menyetujui pratinjau. Perubahan besar sebaiknya dikonfirmasi ulang ke klien.</p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Template & Warna</CardTitle>
            {requestedTemplateId ? <CardDescription>Pilihan klien: {templates.find((t) => t.id === requestedTemplateId)?.name}.</CardDescription> : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <fieldset>
              <legend className="mb-2 text-body-sm font-semibold text-fg">Template</legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {templates.map((t) => (
                  <label
                    key={t.id}
                    className={cn(
                      "flex min-h-11 cursor-pointer flex-col gap-2 rounded-card border p-3 transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-navy-800/20",
                      v.templateId === t.id ? "border-navy-900 bg-navy-900/[0.03]" : "border-border hover:border-border-strong",
                    )}
                  >
                    <input type="radio" name="template" className="sr-only" checked={v.templateId === t.id} onChange={() => setV((s) => ({ ...s, templateId: t.id, paletteId: t.palettes[0].id }))} />
                    <span className="flex gap-1" aria-hidden>
                      {[t.palettes[0].primary, t.palettes[0].accent, t.palettes[0].secondary, t.palettes[0].background].map((c, i) => (
                        <span key={i} className="h-5 flex-1 rounded border border-black/10" style={{ background: c }} />
                      ))}
                    </span>
                    <span className="flex items-center justify-between gap-2 text-body-sm font-semibold text-fg">
                      {t.name}
                      {t.id === requestedTemplateId ? <Badge tone="gold">Pilihan klien</Badge> : null}
                    </span>
                    <span className="text-caption text-fg-muted">{t.mood}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="Palet warna" helper="Hanya warna yang disediakan template. Varian palet tambahan dibuat bersama template di Tahap 5.">
              <Select value={v.paletteId} onChange={(e) => set("paletteId", e.target.value)}>
                {tpl.palettes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Isi Undangan</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Field label="Judul pembuka" hint="Opsional" error={errors.title}>
              <Input value={v.title} onChange={(e) => set("title", e.target.value)} maxLength={80} placeholder="The Wedding of" />
            </Field>
            <Field label="Nama pasangan / penyelenggara" required error={errors.hosts}>
              <Input value={v.hosts} onChange={(e) => set("hosts", e.target.value)} maxLength={160} />
            </Field>
            <Field label="Teks sambutan" hint={`${v.greeting.length}/1000`} error={errors.greeting} className="md:col-span-2">
              <Textarea rows={3} value={v.greeting} onChange={(e) => set("greeting", e.target.value)} maxLength={1000} />
            </Field>
            <Field label="Informasi tambahan" hint="Opsional" error={errors.extraInfo} className="md:col-span-2" helper="Contoh: dress code, parkir, protokol acara.">
              <Textarea rows={2} value={v.extraInfo} onChange={(e) => set("extraInfo", e.target.value)} maxLength={1000} />
            </Field>
            <Field label="Batas RSVP" hint="Opsional" error={errors.rsvpDeadlineLocal}>
              <Input type="datetime-local" value={v.rsvpDeadlineLocal} onChange={(e) => set("rsvpDeadlineLocal", e.target.value)} />
            </Field>
            <div className="flex flex-col gap-1.5">
              <p className="text-body-sm font-semibold text-fg">Foto sampul & galeri</p>
              <div className="flex min-h-11 items-center gap-2 rounded-input border border-dashed border-border-strong bg-gray-50 px-3 py-2 text-caption text-fg-muted">
                <ImageOff aria-hidden className="size-4 shrink-0" />
                Unggah foto tersedia setelah penyimpanan privat (Supabase Storage) tersambung.
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle>Jadwal Acara</CardTitle>
              <CardDescription>Mis. Akad & Resepsi, atau Registrasi & Acara Utama. Lokasi utama: {venue.name}.</CardDescription>
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={v.sessions.length >= 6}
              onClick={() => set("sessions", [...v.sessions, { id: `s${Date.now().toString(36)}`, name: "", startsAtLocal: v.sessions.at(-1)?.startsAtLocal ?? "", place: venue.name }])}
            >
              <Plus />
              Sesi
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {errors.sessions ? <p role="alert" className="text-body-sm text-danger-fg">{errors.sessions}</p> : null}
            {v.sessions.map((s, i) => (
              <fieldset key={s.id} className="grid gap-3 rounded-card border border-border p-4 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
                <legend className="sr-only">Sesi {i + 1}</legend>
                <Field label="Nama sesi" required error={errors[`sessions.${i}.name`]}>
                  <Input value={s.name} onChange={(e) => setSession(i, { name: e.target.value })} maxLength={60} placeholder="Resepsi" />
                </Field>
                <Field label="Waktu" required error={errors[`sessions.${i}.startsAtLocal`]}>
                  <Input type="datetime-local" value={s.startsAtLocal} onChange={(e) => setSession(i, { startsAtLocal: e.target.value })} />
                </Field>
                <Field label="Tempat">
                  <Input value={s.place} onChange={(e) => setSession(i, { place: e.target.value })} maxLength={120} />
                </Field>
                <Button variant="tertiary" size="icon" aria-label={`Hapus sesi ${s.name || i + 1}`} disabled={v.sessions.length <= 1} onClick={() => set("sessions", v.sessions.filter((_, j) => j !== i))}>
                  <Trash2 />
                </Button>
              </fieldset>
            ))}
          </CardContent>
        </Card>
      </div>

      <aside aria-label="Pratinjau undangan" className="lg:sticky lg:top-20 lg:self-start">
        <p className="mb-2 flex items-center justify-between text-caption font-semibold text-fg-muted">
          Pratinjau langsung
          <span className="font-normal">Tampilan final template: Tahap 5</span>
        </p>
        <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-[28px] border-[6px] border-navy-900 shadow-floating">
          <div className="max-h-[70vh] overflow-y-auto" style={{ background: palette.background, color: palette.ink }}>
            <div className="flex flex-col items-center gap-3 px-6 pb-8 pt-10 text-center" style={{ background: palette.primary, color: palette.onPrimary }}>
              <p className="text-caption uppercase tracking-[0.25em] opacity-80">{v.title || " "}</p>
              <p className="font-display text-[1.75rem] leading-tight [overflow-wrap:anywhere]">{v.hosts || "Nama Penyelenggara"}</p>
              <span aria-hidden className="h-px w-16" style={{ background: palette.accent }} />
              <p className="text-caption opacity-90">Kepada Yth.</p>
              <p className="text-body-sm font-semibold">{sampleGuest}</p>
            </div>
            <div className="flex flex-col gap-5 px-6 py-6 text-body-sm">
              {v.greeting ? <p className="text-center leading-relaxed">{v.greeting}</p> : <p className="text-center opacity-60">Teks sambutan belum diisi.</p>}
              {v.sessions.map((s) => (
                <div key={s.id} className="flex flex-col items-center gap-1 rounded-card border px-4 py-3 text-center" style={{ borderColor: palette.accent }}>
                  <p className="font-display text-body-lg font-semibold">{s.name || "Sesi"}</p>
                  <p className="flex items-center gap-1.5 text-caption">
                    <CalendarClock aria-hidden className="size-3.5" />
                    {localLabel(s.startsAtLocal, timezone)}
                  </p>
                  <p className="flex items-center gap-1.5 text-caption">
                    <MapPin aria-hidden className="size-3.5" />
                    {s.place || venue.name}
                  </p>
                </div>
              ))}
              {v.extraInfo ? <p className="text-center text-caption leading-relaxed">{v.extraInfo}</p> : null}
              {v.rsvpDeadlineLocal ? <p className="text-center text-caption">Mohon konfirmasi kehadiran sebelum {localLabel(v.rsvpDeadlineLocal, timezone)}.</p> : null}
              <div className="flex flex-col gap-2">
                <span className="rounded-button py-3 text-center text-body-sm font-semibold" style={{ background: palette.primary, color: palette.onPrimary }}>
                  Konfirmasi Kehadiran
                </span>
                <span className="rounded-button border py-3 text-center text-body-sm font-semibold" style={{ borderColor: palette.primary }}>
                  Lihat QR Saya
                </span>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
