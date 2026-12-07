"use client";

import { Check, FileSpreadsheet, ImagePlus, Plus, Sparkles, Trash2, TriangleAlert, UserPlus, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { GuestImportDialog } from "@/components/admin/guests/guest-import-dialog";
import { DemoTag } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";
import { notify } from "@/components/ui/toast";
import { parseDraftGuestFile } from "@/lib/actions/client";
import { validateGuestRows } from "@/lib/domain/guests";
import { EVENT_TYPE_LABEL } from "@/lib/domain/labels";
import { MAX_ORDER_PHOTOS, quotaWarning } from "@/lib/domain/order-form";
import { formatPhone, normalizePhone } from "@/lib/domain/phone";
import { TEMPLATE_CATEGORY_LABEL, TEMPLATES } from "@/lib/domain/templates";
import { MUSIC_NOTE_MAX } from "@/lib/domain/order-form";
import { ADAT_CULTURES } from "@/templates/undangan/adat-nusantara/cultures";
import type { OrderFormDraftData, Package } from "@/lib/domain/types";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

type Data = OrderFormDraftData;
type Set<K extends keyof Data> = (v: Data[K]) => void;
type Errors = Record<string, string>;

const TZ = [
  ["Asia/Jakarta", "WIB — Waktu Indonesia Barat"],
  ["Asia/Makassar", "WITA — Waktu Indonesia Tengah"],
  ["Asia/Jayapura", "WIT — Waktu Indonesia Timur"],
] as const;

/* ------------------------------ 1. Pemesan ------------------------------ */

export function BookerStep({ value, set, errors, readOnly }: { value: Data["booker"]; set: Set<"booker">; errors: Errors; readOnly: boolean }) {
  const up = (k: keyof Data["booker"]) => (e: React.ChangeEvent<HTMLInputElement>) => set({ ...value, [k]: e.target.value });
  if (readOnly) {
    return (
      <Banner tone="info" title="Data pemesan">
        {value.name} · {value.email} · {value.phone}
        {value.institution ? ` · ${value.institution}` : ""}
        <span className="mt-1 block">Ubah data pemesan lewat halaman Profil.</span>
      </Banner>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Nama lengkap" required error={errors["booker.name"]}>
        <Input value={value.name} onChange={up("name")} autoComplete="name" maxLength={120} />
      </Field>
      <Field label="Email" required error={errors["booker.email"]}>
        <Input type="email" value={value.email} onChange={up("email")} autoComplete="email" inputMode="email" />
      </Field>
      <Field label="Nomor WhatsApp" required error={errors["booker.phone"]} helper="Untuk konfirmasi pesanan dan pengingat pembayaran.">
        <Input type="tel" value={value.phone} onChange={up("phone")} autoComplete="tel" inputMode="tel" placeholder="0812-3456-7890" />
      </Field>
      <Field label="Instansi" hint="Opsional" error={errors["booker.institution"]}>
        <Input value={value.institution} onChange={up("institution")} autoComplete="organization" maxLength={120} />
      </Field>
    </div>
  );
}

/* ------------------------------ 2. Acara ------------------------------ */

export function EventStep({ value, set, errors, photos }: { value: Data["event"]; set: Set<"event">; errors: Errors; photos: React.ReactNode }) {
  const up = (k: keyof Data["event"]) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set({ ...value, [k]: e.target.value });
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama acara" required error={errors["event.name"]} className="sm:col-span-2">
          <Input value={value.name} onChange={up("name")} maxLength={120} placeholder="Contoh: Pernikahan Anisa & Bima" />
        </Field>
        <Field label="Jenis acara" required error={errors["event.type"]}>
          <Select value={value.type} onChange={up("type")}>
            <option value="">Pilih jenis acara</option>
            {Object.entries(EVENT_TYPE_LABEL).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Zona waktu" required error={errors["event.timezone"]}>
          <Select value={value.timezone} onChange={up("timezone")}>
            {TZ.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Tanggal" required error={errors["event.date"]}>
          <Input type="date" value={value.date} min={today} onChange={up("date")} />
        </Field>
        <Field label="Jam mulai" required error={errors["event.time"]}>
          <Input type="time" value={value.time} onChange={up("time")} />
        </Field>
        <Field label="Nama lokasi" required error={errors["event.venueName"]}>
          <Input value={value.venueName} onChange={up("venueName")} maxLength={120} placeholder="Gedung, hotel, atau rumah" />
        </Field>
        <Field label="Link Google Maps" hint="Opsional" error={errors["event.mapUrl"]}>
          <Input type="url" value={value.mapUrl} onChange={up("mapUrl")} inputMode="url" placeholder="https://maps.app.goo.gl/…" />
        </Field>
        <Field label="Alamat lengkap" required error={errors["event.venueAddress"]} className="sm:col-span-2">
          <Textarea rows={2} value={value.venueAddress} onChange={up("venueAddress")} maxLength={300} />
        </Field>
        <Field label="Deskripsi atau catatan untuk tim" hint="Opsional" error={errors["event.notes"]} className="sm:col-span-2" helper="Misalnya urutan acara, dress code, atau ejaan nama yang harus diperhatikan.">
          <Textarea rows={3} value={value.notes} onChange={up("notes")} maxLength={1000} />
        </Field>
      </div>

      <fieldset className="flex flex-col gap-3 rounded-card border border-border p-4">
        <legend className="px-1 text-body-sm font-semibold text-fg">Sesi tambahan (opsional)</legend>
        <p className="text-caption text-fg-muted">Contoh: akad dan resepsi di jam berbeda. Maksimal 4 sesi tambahan.</p>
        {value.sessions.map((s, i) => {
          const setS = (patch: Partial<typeof s>) => set({ ...value, sessions: value.sessions.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
          return (
            <div key={i} className="grid gap-3 rounded-card bg-gray-50 p-3 sm:grid-cols-[1fr_9rem_7rem_1fr_auto] sm:items-end">
              <Field label="Nama sesi" error={errors[`event.sessions.${i}.name`]}>
                <Input value={s.name} onChange={(e) => setS({ name: e.target.value })} placeholder="Resepsi" maxLength={60} />
              </Field>
              <Field label="Tanggal" error={errors[`event.sessions.${i}.date`]}>
                <Input type="date" value={s.date} min={today} onChange={(e) => setS({ date: e.target.value })} />
              </Field>
              <Field label="Jam" error={errors[`event.sessions.${i}.time`]}>
                <Input type="time" value={s.time} onChange={(e) => setS({ time: e.target.value })} />
              </Field>
              <Field label="Tempat" hint="Kosong = lokasi utama">
                <Input value={s.place} onChange={(e) => setS({ place: e.target.value })} maxLength={120} />
              </Field>
              <Button variant="tertiary" size="icon" aria-label={`Hapus sesi ${s.name || i + 1}`} onClick={() => set({ ...value, sessions: value.sessions.filter((_, j) => j !== i) })}>
                <Trash2 />
              </Button>
            </div>
          );
        })}
        {value.sessions.length < 4 ? (
          <Button variant="secondary" size="sm" className="w-fit" onClick={() => set({ ...value, sessions: [...value.sessions, { name: "", date: value.date, time: "", place: "" }] })}>
            <Plus aria-hidden />
            Tambah Sesi
          </Button>
        ) : null}
      </fieldset>
      {photos}
    </div>
  );
}

export function PhotoPicker({ photoIds, busy, onAdd, onRemove }: { photoIds: string[]; busy: boolean; onAdd: (f: File) => void; onRemove: (id: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <fieldset className="flex flex-col gap-3 rounded-card border border-border p-4">
      <legend className="px-1 text-body-sm font-semibold text-fg">Foto untuk undangan (opsional)</legend>
      <p className="text-caption text-fg-muted">Maksimal {MAX_ORDER_PHOTOS} foto, JPG/PNG/WebP. Foto dikompres otomatis dan disimpan privat.</p>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {photoIds.map((id) => (
          <li key={id} className="relative aspect-square overflow-hidden rounded-card border border-border bg-gray-50">
            {/* eslint-disable-next-line @next/next/no-img-element -- foto privat lewat route bersesi */}
            <img src={`/klien/foto/${id}`} alt="Foto undangan" className="size-full object-cover" />
            <button type="button" onClick={() => onRemove(id)} aria-label="Hapus foto" className="focus-ring absolute right-1 top-1 flex size-11 items-center justify-center rounded-full bg-navy-900/80 text-white">
              <X className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label="Pilih foto undangan"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onAdd(f);
        }}
      />
      {photoIds.length < MAX_ORDER_PHOTOS ? (
        <Button variant="secondary" size="sm" className="w-fit" loading={busy} loadingText="Mengunggah…" onClick={() => ref.current?.click()}>
          <ImagePlus aria-hidden />
          Tambah Foto
        </Button>
      ) : null}
    </fieldset>
  );
}

/* ------------------------------ 3. Paket ------------------------------ */

export function PackageStep({ packages, value, onChange, error, locked }: { packages: Package[]; value: string; onChange: (id: string) => void; error?: string; locked: boolean }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="sr-only">Pilih paket</legend>
      <p className="flex items-center gap-2 text-caption text-fg-muted">
        Harga dan fasilitas mengikuti pengaturan admin. <DemoTag />
      </p>
      {locked ? <Banner tone="info">Paket tidak bisa diganti saat memperbaiki pesanan karena invoice DP sudah terbit.</Banner> : null}
      {error ? <p role="alert" className="text-body-sm font-semibold text-danger-fg">{error}</p> : null}
      {packages.length === 0 ? (
        <Banner tone="warning" title="Paket belum tersedia">
          Tim Digivit sedang menyiapkan daftar paket. Draf Anda tetap tersimpan; lanjutkan setelah paket tersedia.
        </Banner>
      ) : null}
      <div className="grid gap-4 md:grid-cols-3">
        {packages.map((p) => {
          const checked = value === p.id;
          return (
            <label
              key={p.id}
              className={cn(
                "relative flex cursor-pointer flex-col gap-3 rounded-card-lg border-2 bg-surface p-5 transition-colors focus-within:ring-2 focus-within:ring-ring",
                checked ? "border-navy-900 shadow-floating" : "border-border hover:border-border-strong",
                locked && !checked && "cursor-not-allowed opacity-50",
              )}
            >
              <input type="radio" name="paket" className="sr-only" checked={checked} disabled={locked && !checked} onChange={() => onChange(p.id)} />
              {p.isRecommended ? (
                <Badge tone="gold" className="w-fit">
                  <Sparkles aria-hidden className="size-3.5" />
                  Rekomendasi
                </Badge>
              ) : null}
              <div>
                <p className="text-h4 text-fg">{p.name}</p>
                <p className="text-body-sm text-fg-muted">{p.description}</p>
              </div>
              <p className="text-h3 font-semibold tabular-nums text-navy-900">{formatRupiah(p.price)}</p>
              <p className="text-body-sm font-semibold text-fg">Kuota {p.maxInvites.toLocaleString("id-ID")} undangan</p>
              <ul className="flex flex-col gap-1.5 text-body-sm text-fg">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
                    {f}
                  </li>
                ))}
              </ul>
              <span className={cn("mt-auto flex min-h-11 items-center justify-center rounded-button text-body-sm font-semibold", checked ? "bg-navy-900 text-white" : "border border-border-strong text-navy-900")}>
                {checked ? "Paket dipilih" : "Pilih Paket"}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/* ------------------------------ 4. Template ------------------------------ */

export function TemplateStep({
  value,
  onChange,
  error,
  cultureId,
  onCulture,
  music,
  onMusic,
  errors,
}: {
  value: string;
  onChange: (id: string) => void;
  error?: string;
  cultureId: string;
  onCulture: (id: string) => void;
  music: Data["music"];
  onMusic: (m: Data["music"]) => void;
  errors: Errors;
}) {
  return (
    <div className="flex flex-col gap-8">
    <fieldset className="flex flex-col gap-3">
      <legend className="sr-only">Pilih template undangan</legend>
      <p className="text-caption text-fg-muted">Template bersifat tetap. Anda mengisi teks dan memilih warna yang disediakan template; tim Digivit menyusunnya.</p>
      {error ? <p role="alert" className="text-body-sm font-semibold text-danger-fg">{error}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map((t) => {
          const pal = t.palettes[0];
          const checked = value === t.id;
          return (
            <label key={t.id} className={cn("flex cursor-pointer flex-col overflow-hidden rounded-card-lg border-2 bg-surface transition-colors focus-within:ring-2 focus-within:ring-ring", checked ? "border-navy-900 shadow-floating" : "border-border hover:border-border-strong")}>
              <input type="radio" name="template" className="sr-only" checked={checked} onChange={() => onChange(t.id)} />
              {/* Pratinjau mini: warna = DATA palet template */}
              <div aria-hidden className="flex h-36 flex-col items-center justify-center gap-2" style={{ background: pal.primary, color: pal.onPrimary }}>
                <span className="text-[10px] uppercase tracking-[0.3em] opacity-80">Undangan</span>
                <span className="font-display text-xl">Nama & Nama</span>
                <span className="h-px w-12" style={{ background: pal.accent }} />
              </div>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-fg">{t.name}</p>
                  <Badge tone="neutral">{TEMPLATE_CATEGORY_LABEL[t.category]}</Badge>
                </div>
                <p className="text-caption text-fg-muted">{t.description}</p>
                <a href={`/contoh/${t.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 self-start text-body-sm font-semibold text-navy-700 underline underline-offset-2">
                  Lihat contoh lengkap
                  <span className="sr-only"> template {t.name} (tab baru)</span>
                </a>
                <span className={cn("mt-auto flex min-h-11 items-center justify-center rounded-button text-body-sm font-semibold", checked ? "bg-navy-900 text-white" : "border border-border-strong text-navy-900")}>
                  {checked ? "Template dipilih" : "Pilih Template"}
                </span>
              </div>
            </label>
          );
        })}
      </div>
    </fieldset>
    {value === "adat-nusantara" ? (
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-body font-semibold text-fg">Budaya untuk template Adat/Nusantara</legend>
        <p className="text-caption text-fg-muted">Setiap budaya punya motif dan warna sendiri; motif tidak dicampur.</p>
        {errors.cultureId ? <p role="alert" className="text-body-sm font-semibold text-danger-fg">{errors.cultureId}</p> : null}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {ADAT_CULTURES.map((c) => (
            <label key={c.id} className={cn("flex min-h-11 cursor-pointer flex-col gap-0.5 rounded-card border-2 bg-surface p-3 focus-within:ring-2 focus-within:ring-ring", cultureId === c.id ? "border-navy-900" : "border-border hover:border-border-strong")}>
              <input type="radio" name="culture" className="sr-only" checked={cultureId === c.id} onChange={() => onCulture(c.id)} />
              <span className="font-semibold text-fg">{c.name}</span>
              <span className="text-caption text-fg-muted">{c.motifs}</span>
              <a href={`/contoh/adat-nusantara?budaya=${c.id}`} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center self-start text-caption font-semibold text-navy-700 underline underline-offset-2">
                Lihat contoh<span className="sr-only"> budaya {c.name} (tab baru)</span>
              </a>
            </label>
          ))}
        </div>
      </fieldset>
    ) : null}
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-body font-semibold text-fg">Musik latar undangan</legend>
      <p className="text-caption text-fg-muted">Bila memakai musik, lagu diputar otomatis saat tamu membuka undangan dan tamu bisa menjedanya. Lagu disiapkan tim Digivit.</p>
      {errors["music.wanted"] ? <p role="alert" className="text-body-sm font-semibold text-danger-fg">{errors["music.wanted"]}</p> : null}
      <div className="grid gap-2 sm:grid-cols-2">
        {(
          [
            [false, "Tanpa musik", "Undangan tampil tanpa tombol musik."],
            [true, "Pakai musik", "Tulis lagu yang diinginkan (opsional)."],
          ] as const
        ).map(([v, label, hint]) => (
          <label key={label} className={cn("flex min-h-11 cursor-pointer flex-col gap-0.5 rounded-card border-2 bg-surface p-3 focus-within:ring-2 focus-within:ring-ring", music.wanted === v ? "border-navy-900" : "border-border hover:border-border-strong")}>
            <input type="radio" name="music" className="sr-only" checked={music.wanted === v} onChange={() => onMusic({ ...music, wanted: v })} />
            <span className="font-semibold text-fg">{label}</span>
            <span className="text-caption text-fg-muted">{hint}</span>
          </label>
        ))}
      </div>
      {music.wanted ? (
        <Field label="Lagu yang diinginkan" hint={`Opsional · ${music.note.length}/${MUSIC_NOTE_MAX}`} error={errors["music.note"]} helper="Mis. judul dan penyanyi, atau &ldquo;instrumental piano&rdquo;. Bila lagu berhak cipta, tim kami akan mengonfirmasi.">
          <Input value={music.note} onChange={(e) => onMusic({ ...music, note: e.target.value })} maxLength={MUSIC_NOTE_MAX} />
        </Field>
      ) : null}
    </fieldset>
    </div>
  );
}

/* ------------------------------ 5. Tamu ------------------------------ */

export function GuestsStep({ guests, set, error, maxInvites, editable }: { guests: Data["guests"]; set: Set<"guests">; error?: string; maxInvites: number | null; editable: boolean }) {
  const [row, setRow] = useState({ name: "", phone: "", institution: "", category: "" });
  const [rowErr, setRowErr] = useState<string | null>(null);
  const checked = useMemo(() => validateGuestRows(guests.map((g) => ({ name: g.name, phone: g.phone, institution: g.institution, category: g.category }))), [guests]);
  const problems = checked.filter((r) => r.errors.length || r.warnings.length);
  const quota = maxInvites ? quotaWarning(guests.length, maxInvites) : null;

  function add() {
    if (!row.name.trim()) return setRowErr("Nama wajib diisi.");
    if (row.phone.trim() && !normalizePhone(row.phone)) return setRowErr("Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890.");
    const phone = row.phone.trim() ? normalizePhone(row.phone) : null;
    if (phone && guests.some((g) => normalizePhone(g.phone) === phone)) return setRowErr("Nomor ini sudah ada di daftar.");
    set([...guests, { name: row.name.trim(), phone, institution: row.institution.trim() || null, category: row.category.trim() || null }]);
    setRow({ name: "", phone: "", institution: "", category: "" });
    setRowErr(null);
  }

  if (!editable) {
    return <Banner tone="info">Daftar tamu ({guests.length}) dikelola di halaman Daftar Tamu pesanan.</Banner>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-sm text-fg">
          <strong className="tabular-nums">{guests.length}</strong> tamu{maxInvites ? <span className="text-fg-muted"> · kuota paket {maxInvites.toLocaleString("id-ID")}</span> : null}
        </p>
        <GuestImportDialog
          templateHref="/klien/template-tamu"
          actions={{
            parse: parseDraftGuestFile,
            commit: async (raw) => {
              const existing = guests.map((g) => ({ phone: normalizePhone(g.phone), email: null }));
              const valid = validateGuestRows(raw, existing).filter((r) => !r.errors.length);
              if (!valid.length) return { ok: false, message: "Tidak ada baris yang valid." };
              set([...guests, ...valid.map((r) => ({ name: r.name, phone: r.phone, institution: r.institution, category: r.category }))]);
              return { ok: true, message: `${valid.length} tamu ditambahkan ke draf.`, data: { imported: valid.length } };
            },
          }}
          trigger={
            <Button variant="secondary">
              <FileSpreadsheet aria-hidden />
              Impor Excel
            </Button>
          }
        />
      </div>
      {quota ? <Banner tone="warning" icon={<TriangleAlert />}>{quota}</Banner> : null}
      {error ? <Banner tone="danger">{error}</Banner> : null}

      <form
        className="grid gap-3 rounded-card border border-border bg-gray-50 p-4 sm:grid-cols-[1.3fr_1fr_1fr_0.8fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <Field label="Nama tamu" error={rowErr ?? undefined}>
          <Input value={row.name} onChange={(e) => setRow({ ...row, name: e.target.value })} maxLength={120} />
        </Field>
        <Field label="WhatsApp">
          <Input type="tel" inputMode="tel" value={row.phone} onChange={(e) => setRow({ ...row, phone: e.target.value })} placeholder="0812…" />
        </Field>
        <Field label="Instansi">
          <Input value={row.institution} onChange={(e) => setRow({ ...row, institution: e.target.value })} maxLength={120} />
        </Field>
        <Field label="Kategori">
          <Input value={row.category} onChange={(e) => setRow({ ...row, category: e.target.value })} maxLength={60} placeholder="VIP" />
        </Field>
        <Button type="submit">
          <UserPlus aria-hidden />
          Tambah
        </Button>
      </form>

      {problems.length ? (
        <Banner tone="warning" title={`${problems.length} baris perlu dicek`}>
          <ul className="mt-1 list-disc pl-5">
            {problems.slice(0, 5).map((p) => (
              <li key={p.row}>
                {p.name || `Baris ${p.row - 1}`}: {[...p.errors, ...p.warnings].join(" ")}
              </li>
            ))}
          </ul>
        </Banner>
      ) : null}

      {guests.length ? (
        <ul className="max-h-[28rem] divide-y divide-border overflow-y-auto rounded-card border border-border bg-surface">
          {guests.map((g, i) => (
            <li key={`${i}-${g.name}`} className="flex items-center justify-between gap-3 px-4 py-2">
              <div className="min-w-0">
                <p className="truncate text-body-sm font-semibold text-fg">{g.name}</p>
                <p className="truncate text-caption text-fg-muted">{[normalizePhone(g.phone) ? formatPhone(normalizePhone(g.phone)) : g.phone, g.institution, g.category].filter(Boolean).join(" · ") || "Tanpa nomor"}</p>
              </div>
              <Button variant="tertiary" size="icon" aria-label={`Hapus ${g.name}`} onClick={() => set(guests.filter((_, j) => j !== i))}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-card border border-dashed border-border-strong p-6 text-center text-body-sm text-fg-muted">
          Belum ada tamu. Tambahkan satu per satu atau impor dari Excel. Daftar tamu boleh dilengkapi setelah pesanan dikirim, sampai pratinjau disetujui.
        </p>
      )}
    </div>
  );
}

export function notifyResult(r: { ok: boolean; message: string }) {
  if (r.ok) notify.success(r.message);
  else notify.error(r.message);
}
