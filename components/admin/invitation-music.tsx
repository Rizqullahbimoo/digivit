"use client";

import { Music, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { MUSIC_TRACKS } from "@/config/music";
import { Banner } from "@/components/ui/state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { notify } from "@/components/ui/toast";
import { removeInvitationMusic } from "@/lib/actions/admin";
import { MUSIC_ACCEPT, MUSIC_MAX_BYTES, MUSIC_TITLE_MAX } from "@/lib/domain/audio";
import type { MusicRequest } from "@/lib/domain/types";
import { cn } from "@/lib/utils";
import { ActionDialog } from "./action-dialog";

export type MusicFileItem = { id: string; title: string; size: number };

/**
 * Musik latar (keputusan founder 2026-12-06): mengikuti permintaan klien (pakai / tidak),
 * satu file lagu per acara diunggah admin (unggahan baru mengganti yang lama). Diputar otomatis
 * dan berulang saat tamu membuka undangan (tamu bisa menjeda).
 */
export function InvitationMusicCard({
  eventId,
  request,
  files,
  value,
  onChange,
}: {
  eventId: string;
  request: MusicRequest | null;
  files: MusicFileItem[];
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const router = useRouter();
  const uid = useId();
  const input = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const demo = MUSIC_TRACKS;

  async function upload(file: File) {
    if (file.size > MUSIC_MAX_BYTES) return notify.error(`Ukuran file maksimal ${MUSIC_MAX_BYTES / 1024 / 1024} MB.`);
    setBusy(true);
    const fd = new FormData();
    fd.set("file", file);
    fd.set("title", title);
    try {
      const res = await fetch(`/api/admin/acara/${eventId}/musik`, { method: "POST", body: fd });
      const json = (await res.json()) as { ok: boolean; message: string; data?: { id: string } };
      if (!json.ok) return notify.error(json.message);
      notify.success(`${json.message} Dipilih untuk undangan; simpan isi untuk menerapkan.`);
      setTitle("");
      // File lama diganti: pilih file baru bila sebelumnya memakai file unggahan atau belum ada musik.
      if (json.data && (value === null || files.some((f) => f.id === value))) onChange(json.data.id);
      router.refresh();
    } catch {
      notify.error("Unggahan gagal. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const option = (id: string | null, label: string, sub?: string, extra?: React.ReactNode) => (
    <div key={id ?? "none"} className={cn("flex min-h-11 items-center gap-3 rounded-card border p-3", value === id ? "border-navy-900 bg-navy-900/[0.03]" : "border-border")}>
      <label className="flex flex-1 cursor-pointer items-center gap-3">
        <input type="radio" name={`${uid}-music`} checked={value === id} onChange={() => onChange(id)} className="size-4 accent-navy-900" />
        <span className="flex flex-col">
          <span className="text-body-sm font-semibold text-fg">{label}</span>
          {sub ? <span className="text-caption text-fg-muted">{sub}</span> : null}
        </span>
      </label>
      {extra}
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Musik Latar</CardTitle>
        <CardDescription>Satu lagu per acara, diputar otomatis dan berulang saat tamu membuka undangan (mulai saat sentuhan pertama bila browser memblokir); tamu bisa menjeda. Di pratinjau ini tidak diputar sendiri. Maks. {MUSIC_MAX_BYTES / 1024 / 1024} MB, MP3/M4A/AAC/OGG.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {request === null ? (
          <Banner tone="info" title="Klien belum ditanya soal musik">Pesanan lama atau dibuat admin. Konfirmasi ke klien sebelum memasang musik.</Banner>
        ) : request.wanted ? (
          <Banner tone="info" icon={<Music />} title="Klien meminta musik">
            {request.note ? <>Permintaan lagu: &ldquo;{request.note}&rdquo;.</> : "Tanpa judul lagu tertentu."}
          </Banner>
        ) : (
          <Banner tone="warning" title="Klien memilih tanpa musik">Jangan pasang musik kecuali klien mengubah permintaannya.</Banner>
        )}

        <div role="radiogroup" aria-label="Musik undangan" className="flex flex-col gap-2">
          {option(null, "Tanpa musik")}
          {files.map((f) =>
            option(
              f.id,
              f.title,
              `${(f.size / 1024 / 1024).toFixed(1)} MB · diunggah admin`,
              <span className="flex items-center gap-2">
                <audio controls preload="none" src={`/api/admin/musik/${f.id}`} className="hidden h-9 w-48 sm:block" aria-label={`Dengar ${f.title}`} />
                <ActionDialog
                  trigger={
                    <Button size="icon" variant="tertiary" aria-label={`Hapus ${f.title}`}>
                      <Trash2 />
                    </Button>
                  }
                  title="Hapus file musik?"
                  description={value === f.id ? "File ini sedang dipakai. Undangan akan tampil tanpa musik." : "File dihapus dari acara ini."}
                  confirmLabel="Hapus"
                  confirmVariant="danger"
                  onSubmit={async () => {
                    const r = await removeInvitationMusic(eventId, f.id);
                    if (r.ok && value === f.id) onChange(null);
                    return r;
                  }}
                />
              </span>,
            ),
          )}
          {demo.map((t) => option(t.id, t.title, "Contoh bawaan (DEMO), bukan lagu final"))}
        </div>

        <div className="flex flex-col gap-3 rounded-card border border-dashed border-border-strong p-4">
          <Field label="Judul lagu" hint="Opsional" helper="Kosongkan untuk memakai nama file.">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={MUSIC_TITLE_MAX} placeholder="Mis. Instrumental piano" />
          </Field>
          <input ref={input} type="file" accept={MUSIC_ACCEPT} className="sr-only" id={`${uid}-file`} onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
          <Button variant="secondary" loading={busy} loadingText="Mengunggah…" onClick={() => input.current?.click()} className="self-start">
            <Upload />
            {files.length ? "Ganti File Musik" : "Unggah File Musik"}
          </Button>
          {files.length ? <p className="text-caption text-fg-muted">Satu lagu per acara. File baru menggantikan &ldquo;{files[0].title}&rdquo;.</p> : null}
        </div>
      </CardContent>
    </Card>
  );
}
