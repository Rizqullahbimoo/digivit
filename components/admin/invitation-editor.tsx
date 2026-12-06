"use client";

import { Copy, Eye, EyeOff, ImageOff, Monitor, Plus, Save, Smartphone, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { ADAT_CULTURES, DEFAULT_CULTURE, getCulture } from "@/templates/undangan/adat-nusantara/cultures";
import { palettesFor } from "@/lib/domain/templates";
import { InvitationMusicCard, type MusicFileItem } from "./invitation-music";
import { Badge, InvitationStatusBadge } from "@/components/ui/badge";
import { TemplateFrame } from "@/components/invitation/template-frame";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { notify } from "@/components/ui/toast";
import { saveInvitation, setInvitationPublished, type InvitationFormValues } from "@/lib/actions/admin";
import { fromLocalInput } from "@/lib/domain/dates";
import { COUPLE_MAX, GALLERY_MAX, isCorporateLayout } from "@/lib/domain/invitation";
import type { EventType, InvitationTemplate, MusicRequest, TemplateId } from "@/lib/domain/types";
import { buildInvitationView } from "@/templates/undangan/_shared/build";
import { TEMPLATE_FIELDS } from "@/templates/undangan/fields";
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
  couple: { name: string; detail: string }[];
  coverPhotoId: string | null;
  galleryPhotoIds: string[];
  logoPhotoId: string | null;
  musicId: string | null;
  cultureId: string | null;
};

export function InvitationEditor({
  eventId,
  timezone,
  templates,
  status,
  requestedTemplateId,
  orderStatus,
  sampleGuest,
  venue,
  event,
  photoIds,
  publicLink,
  demoQrSvg,
  nowIso,
  musicFiles,
  musicRequest,
  requestedCultureId,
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
  event: { name: string; clientName: string; type: EventType; startsAt: string };
  /** Foto unggahan klien di pesanan ini (sumber sampul/galeri/logo). */
  photoIds: string[];
  /** Link umum /i/[slug] (tanpa nama tamu); null bila undangan belum pernah disimpan. */
  publicLink: string | null;
  demoQrSvg: string;
  /** Waktu server saat render (hitung mundur awal sama di server & browser). */
  nowIso: string;
  musicFiles: MusicFileItem[];
  musicRequest: MusicRequest | null;
  requestedCultureId: string | null;
  initial: V;
}) {
  const [v, setV] = useState<V>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(v) !== saved;
  const tpl = templates.find((t) => t.id === v.templateId) ?? templates[0];
  const fields = TEMPLATE_FIELDS[tpl.id];
  const showCouple = fields.couple && !isCorporateLayout(tpl.id, event.type);
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const view = useMemo(
    () =>
      buildInvitationView({
        mode: "preview",
        templateId: v.templateId,
        content: {
          title: v.title,
          hosts: v.hosts,
          greeting: v.greeting,
          paletteId: v.paletteId,
          extraInfo: v.extraInfo,
          sessions: v.sessions.flatMap((s) => {
            const at = fromLocalInput(s.startsAtLocal, timezone);
            return at ? [{ id: s.id, name: s.name || "Sesi", startsAt: at, place: s.place }] : [];
          }),
          couple: showCouple ? v.couple : [],
          coverPhotoId: v.coverPhotoId,
          galleryPhotoIds: v.galleryPhotoIds,
          logoPhotoId: fields.logo ? v.logoPhotoId : null,
          musicId: v.musicId,
          cultureId: v.cultureId,
        },
        event: { name: event.name, clientName: event.clientName, type: event.type, timezone, venueName: venue.name, venueAddress: venue.address, mapUrl: venue.mapUrl, startsAt: event.startsAt },
        rsvpDeadline: v.rsvpDeadlineLocal ? fromLocalInput(v.rsvpDeadlineLocal, timezone) : null,
        photoUrl: (id) => `/api/admin/foto-pesanan/${id}`,
        guest: { name: sampleGuest, code: "", maxCompanions: 1 },
        qr: { svg: demoQrSvg, pngUrl: null, demo: true },
        now: new Date(nowIso),
        musicFile: (() => {
          const f = musicFiles.find((x) => x.id === v.musicId);
          return f ? { id: f.id, title: f.title, src: `/api/admin/musik/${f.id}` } : null;
        })(),
      }),
    [v, timezone, event, venue, sampleGuest, demoQrSvg, showCouple, fields.logo, nowIso, musicFiles],
  );
  const set = <K extends keyof V>(k: K, val: V[K]) => setV((s) => ({ ...s, [k]: val }));
  const setSession = (i: number, patch: Partial<Session>) => setV((s) => ({ ...s, sessions: s.sessions.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));

  async function save() {
    setBusy(true);
    const payload: InvitationFormValues = { ...v, couple: showCouple ? v.couple : [], logoPhotoId: fields.logo ? v.logoPhotoId : null, timezone };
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
    <div className={cn("grid grid-cols-1 gap-6", device === "mobile" && "lg:grid-cols-[minmax(0,1fr)_388px]")}>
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
                    <input type="radio" name="template" className="sr-only" checked={v.templateId === t.id} onChange={() =>
                        setV((s) => {
                          const cultureId = t.id === "adat-nusantara" ? (s.cultureId ?? requestedCultureId ?? DEFAULT_CULTURE) : null;
                          return { ...s, templateId: t.id, cultureId, paletteId: palettesFor(t, cultureId)[0].id };
                        })
                      } />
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
            {tpl.id === "adat-nusantara" ? (
              <Field
                label="Budaya"
                helper={`Motif: ${getCulture(v.cultureId).motifs}. Motif antarbudaya tidak dicampur.`}
                hint={requestedCultureId ? `Pilihan klien: ${getCulture(requestedCultureId).name}` : undefined}
              >
                <Select value={v.cultureId ?? DEFAULT_CULTURE} onChange={(e) => setV((s) => ({ ...s, cultureId: e.target.value, paletteId: palettesFor(tpl, e.target.value)[0].id }))}>
                  {ADAT_CULTURES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : null}
            <Field label="Palet warna" helper="Hanya pilihan warna yang disediakan template (kontras teks sudah dicek).">
              <Select value={v.paletteId} onChange={(e) => set("paletteId", e.target.value)}>
                {palettesFor(tpl, v.cultureId).map((p) => (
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
          </CardContent>
        </Card>

        {showCouple ? (
          <Card>
            <CardHeader>
              <CardTitle>Mempelai</CardTitle>
              <CardDescription>Opsional. Nama lengkap dan keterangan, mis. &ldquo;Putri dari Bpk. ... &amp; Ibu ...&rdquo;.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {Array.from({ length: COUPLE_MAX }, (_, i) => {
                const c = v.couple[i] ?? { name: "", detail: "" };
                const put = (patch: Partial<typeof c>) =>
                  setV((s) => {
                    const next = Array.from({ length: COUPLE_MAX }, (_, j) => s.couple[j] ?? { name: "", detail: "" });
                    next[i] = { ...next[i], ...patch };
                    return { ...s, couple: next };
                  });
                return (
                  <fieldset key={i} className="flex flex-col gap-3">
                    <legend className="mb-2 text-body-sm font-semibold text-fg">Mempelai {i + 1}</legend>
                    <Field label="Nama lengkap" error={errors[`couple.${i}.name`]}>
                      <Input value={c.name} onChange={(e) => put({ name: e.target.value })} maxLength={80} />
                    </Field>
                    <Field label="Keterangan" hint="Opsional">
                      <Input value={c.detail} onChange={(e) => put({ detail: e.target.value })} maxLength={160} />
                    </Field>
                  </fieldset>
                );
              })}
              {errors.couple ? <p role="alert" className="text-body-sm text-danger-fg md:col-span-2">{errors.couple}</p> : null}
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Foto</CardTitle>
            <CardDescription>Dari foto yang diunggah klien saat memesan. Foto pertama sampul, sisanya galeri (maks. {GALLERY_MAX}).</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {photoIds.length === 0 ? (
              <div className="flex min-h-11 items-center gap-2 rounded-input border border-dashed border-border-strong bg-gray-50 px-3 py-2 text-caption text-fg-muted">
                <ImageOff aria-hidden className="size-4 shrink-0" />
                Pesanan ini tidak punya foto. Undangan tetap tampil tanpa foto.
              </div>
            ) : (
              <>
                <PhotoPicker label="Foto sampul" ids={photoIds} selected={v.coverPhotoId ? [v.coverPhotoId] : []} onToggle={(id) => set("coverPhotoId", v.coverPhotoId === id ? null : id)} />
                <PhotoPicker
                  label={`Galeri (${v.galleryPhotoIds.length}/${GALLERY_MAX})`}
                  ids={photoIds}
                  selected={v.galleryPhotoIds}
                  multiple
                  onToggle={(id) => set("galleryPhotoIds", v.galleryPhotoIds.includes(id) ? v.galleryPhotoIds.filter((x) => x !== id) : v.galleryPhotoIds.length < GALLERY_MAX ? [...v.galleryPhotoIds, id] : v.galleryPhotoIds)}
                />
                {fields.logo ? <PhotoPicker label="Logo penyelenggara" ids={photoIds} selected={v.logoPhotoId ? [v.logoPhotoId] : []} onToggle={(id) => set("logoPhotoId", v.logoPhotoId === id ? null : id)} /> : null}
              </>
            )}
          </CardContent>
        </Card>

        <InvitationMusicCard eventId={eventId} request={musicRequest} files={musicFiles} value={v.musicId} onChange={(id) => set("musicId", id)} />

        <Card>
          <CardHeader className="flex-row items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle>{fields.sessionsLabel}</CardTitle>
              <CardDescription>
                {fields.sessionsHint} Lokasi utama: {venue.name}.
              </CardDescription>
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={v.sessions.length >= 8}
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

      <aside aria-label="Pratinjau undangan" className={cn("flex flex-col gap-3", device === "mobile" ? "lg:sticky lg:top-20 lg:self-start" : "lg:order-first")}>
        <div className="flex items-center justify-between gap-2">
          <p className="text-caption font-semibold text-fg-muted">Pratinjau langsung · QR contoh</p>
          <div role="group" aria-label="Ukuran pratinjau" className="flex gap-1">
            <Button size="icon" variant={device === "mobile" ? "secondary" : "tertiary"} aria-pressed={device === "mobile"} aria-label="Ponsel" onClick={() => setDevice("mobile")}>
              <Smartphone />
            </Button>
            <Button size="icon" variant={device === "desktop" ? "secondary" : "tertiary"} aria-pressed={device === "desktop"} aria-label="Desktop" onClick={() => setDevice("desktop")}>
              <Monitor />
            </Button>
          </div>
        </div>
        <TemplateFrame view={view} device={device} />
        {publicLink ? (
          <div className="flex flex-col gap-1 rounded-card border border-border bg-surface p-3">
            <p className="text-caption font-semibold text-fg">Link undangan umum</p>
            <p className="text-caption text-fg-muted">Tanpa nama tamu, RSVP, dan QR. Link pribadi tamu tetap /g/[kode] (dipakai pesan WhatsApp).</p>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded bg-gray-100 px-2 py-1 text-caption">{publicLink}</code>
              <Button size="icon" variant="tertiary" aria-label="Salin link umum" onClick={() => void navigator.clipboard.writeText(publicLink).then(() => notify.success("Link disalin."))}>
                <Copy />
              </Button>
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
}

function PhotoPicker({ label, ids, selected, multiple, onToggle }: { label: string; ids: string[]; selected: string[]; multiple?: boolean; onToggle: (id: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-body-sm font-semibold text-fg">{label}</legend>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        {ids.map((id, n) => {
          const on = selected.includes(id);
          return (
            <label key={id} className={cn("relative block cursor-pointer overflow-hidden rounded-md border-2 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-navy-800/30", on ? "border-navy-900" : "border-transparent")}>
              <input type={multiple ? "checkbox" : "radio"} className="sr-only" checked={on} onChange={() => onToggle(id)} onClick={multiple ? undefined : () => on && onToggle(id)} />
              {/* eslint-disable-next-line @next/next/no-img-element -- foto privat lewat route admin */}
              <img src={`/api/admin/foto-pesanan/${id}`} alt={`Foto ${n + 1}`} loading="lazy" className="aspect-square w-full object-cover" />
              {on ? <span className="absolute right-1 top-1 rounded bg-navy-900 px-1.5 text-[0.6875rem] font-semibold text-white">{multiple ? selected.indexOf(id) + 1 : "✓"}</span> : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
