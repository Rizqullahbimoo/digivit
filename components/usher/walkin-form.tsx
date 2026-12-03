"use client";

import { Camera, RefreshCw, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/field";
import type { WalkinDraft } from "@/lib/domain/walkin";
import { compressImage } from "@/lib/usher/compress-image";

/**
 * Form walk-in (PRD F-FRM-01/02/07, desain 10.7). Dipakai usher dan form mandiri/kiosk.
 * Selfie diambil dari kamera depan dan dikompres di perangkat (maks 1080px, < 300 KB).
 */

const EMPTY: Required<WalkinDraft> = { name: "", institution: "", phone: "", email: "", photo: "", consent: false };

export type WalkinSubmitResult = { ok: true } | { ok: false; message: string; fieldErrors?: Record<string, string> };

export function WalkinForm({
  photoRequired,
  mode,
  onSubmit,
  submitLabel = "Simpan Walk-in",
  honeypot = false,
}: {
  photoRequired: boolean;
  mode: "usher" | "self";
  onSubmit: (data: WalkinDraft, extra: { website: string }) => Promise<WalkinSubmitResult>;
  submitLabel?: string;
  honeypot?: boolean;
}) {
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [website, setWebsite] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof typeof EMPTY>(k: K, val: (typeof EMPTY)[K]) => setV((s) => ({ ...s, [k]: val }));
  const self = mode === "self";

  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoBusy(true);
    try {
      set("photo", await compressImage(file));
      setErrors((e) => ({ ...e, photo: "" }));
    } catch {
      setErrors((e) => ({ ...e, photo: "Foto tidak bisa diproses. Ambil ulang foto." }));
    } finally {
      setPhotoBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setFormError(null);
        const r = await onSubmit(v, { website });
        setBusy(false);
        if (!r.ok) {
          setErrors(r.fieldErrors ?? {});
          setFormError(r.fieldErrors && Object.keys(r.fieldErrors).length ? null : r.message);
          const first = Object.keys(r.fieldErrors ?? {})[0];
          if (first) document.getElementById(`wi-${first}`)?.focus();
          return;
        }
        setV(EMPTY);
        setErrors({});
      }}
    >
      <Field label="Nama lengkap" required error={errors.name} id="wi-name">
        <Input value={v.name} onChange={(e) => set("name", e.target.value)} autoComplete={self ? "name" : "off"} maxLength={120} className="text-body-lg" />
      </Field>
      <Field label="Instansi" hint="Opsional" error={errors.institution} id="wi-institution">
        <Input value={v.institution} onChange={(e) => set("institution", e.target.value)} autoComplete={self ? "organization" : "off"} maxLength={120} />
      </Field>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Nomor HP / WhatsApp" error={errors.phone} id="wi-phone" helper="Isi nomor HP atau email (salah satu).">
          <Input type="tel" inputMode="tel" value={v.phone} onChange={(e) => set("phone", e.target.value)} autoComplete={self ? "tel" : "off"} placeholder="0812-3456-7890" />
        </Field>
        <Field label="Email" error={errors.email} id="wi-email">
          <Input type="email" inputMode="email" value={v.email} onChange={(e) => set("email", e.target.value)} autoComplete={self ? "email" : "off"} />
        </Field>
      </div>

      <div className="flex flex-col gap-2" id="wi-photo" tabIndex={-1}>
        <p className="text-body-sm font-semibold text-fg">
          Foto selfie {photoRequired ? <span className="text-danger-fg">*</span> : <span className="font-normal text-fg-muted">(opsional)</span>}
        </p>
        {v.photo ? (
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau data URL lokal */}
            <img src={v.photo} alt="Pratinjau foto selfie" className="size-24 rounded-card object-cover" />
            <div className="flex flex-col gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                <RefreshCw />
                Ambil Ulang
              </Button>
              <Button type="button" variant="tertiary" size="sm" onClick={() => set("photo", "")}>
                <Trash2 />
                Hapus Foto
              </Button>
            </div>
          </div>
        ) : (
          <Button type="button" variant="secondary" onClick={() => fileRef.current?.click()} loading={photoBusy} loadingText="Memproses foto…" className="w-fit">
            <Camera />
            Ambil Foto
          </Button>
        )}
        <input ref={fileRef} type="file" accept="image/*" capture="user" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => pickPhoto(e.target.files?.[0])} />
        {errors.photo ? (
          <p role="alert" className="text-caption text-danger-fg">
            {errors.photo}
          </p>
        ) : null}
      </div>

      {honeypot ? (
        // Kolom jebakan bot (PRD F-FRM-05): tersembunyi dari manusia dan pembaca layar.
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Situs web
            <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} name="website" />
          </label>
        </div>
      ) : null}

      <div id="wi-consent" tabIndex={-1} className="rounded-card border border-border p-3">
        <Checkbox
          checked={v.consent}
          onChange={(e) => set("consent", e.target.checked)}
          label={self ? "Saya setuju data dan foto saya dicatat sebagai buku tamu acara ini." : "Tamu setuju data dan fotonya dicatat sebagai buku tamu acara ini."}
          description="Data hanya dipakai penyelenggara untuk daftar hadir dan tidak dibagikan ke pihak lain."
          aria-invalid={Boolean(errors.consent)}
        />
        {errors.consent ? (
          <p role="alert" className="mt-1 text-caption text-danger-fg">
            {errors.consent}
          </p>
        ) : null}
      </div>

      {formError ? (
        <p role="alert" className="rounded-card bg-danger-bg p-3 text-body-sm text-danger-fg">
          {formError}
        </p>
      ) : null}

      <Button type="submit" size="lg" fullWidth loading={busy} loadingText="Menyimpan…" disabled={photoBusy}>
        {submitLabel}
      </Button>
    </form>
  );
}
