"use client";

import { Download, KeyRound, Link2, Plus, RefreshCw, ShieldOff, Smartphone } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Checkbox, Field, Input } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";
import { notify } from "@/components/ui/toast";
import { createClientAccess, createUsherAccess, revokeUsherAccess, updateClientAccess } from "@/lib/actions/admin";
import { ActionDialog } from "./action-dialog";
import { CopyButton } from "./copy-button";

type UsherView = { id: string; label: string; link: string; validLabel: string; state: "active" | "scheduled" | "expired" | "revoked"; revokedLabel: string | null; scans: number };
type ClientView = { id: string; link: string; canDownload: boolean; hidePhone: boolean; createdLabel: string } | null;

const STATE = {
  active: { label: "Aktif", tone: "success" },
  scheduled: { label: "Belum berlaku", tone: "info" },
  expired: { label: "Kedaluwarsa", tone: "neutral" },
  revoked: { label: "Dicabut", tone: "danger" },
} as const;

export function AccessManager({ eventId, ushers, client, resultsLocked, walkin }: { eventId: string; ushers: UsherView[]; client: ClientView; resultsLocked: boolean; walkin: { enabled: boolean; link: string; kioskLink: string } }) {
  const [label, setLabel] = useState("");
  const [labelError, setLabelError] = useState<string>();
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<{ pin: string; link: string; label: string } | null>(null);
  const [revoking, setRevoking] = useState<UsherView | null>(null);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    const res = await createUsherAccess(eventId, label);
    setCreating(false);
    if (!res.ok) {
      setLabelError(res.fieldErrors?.[""] ?? res.message);
      return;
    }
    if (!res.data) return;
    setLabelError(undefined);
    notify.success(res.message);
    setCreated({ pin: res.data.pin, link: res.data.link, label });
    setLabel("");
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <Card className="xl:col-span-2">
        <CardHeader>
          <CardTitle>Akses Usher</CardTitle>
          <CardDescription>Satu akses per perangkat atau pos. Berlaku H-1 sampai H+1 acara [asumsi PRD]. Usher tidak bisa melihat data keuangan atau pengaturan.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <form onSubmit={create} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Field label="Nama perangkat / pos" error={labelError} className="sm:w-80">
              <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Contoh: Pintu Utama — Rina" maxLength={60} />
            </Field>
            <Button type="submit" loading={creating} loadingText="Membuat…">
              <Plus />
              Buat Akses Usher
            </Button>
          </form>
          {ushers.length === 0 ? (
            <EmptyState compact icon={<Smartphone />} title="Belum ada akses usher" description="Buat akses untuk setiap perangkat yang akan memindai QR di pintu masuk." />
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-card border border-border">
              {ushers.map((u) => (
                <li key={u.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="flex flex-wrap items-center gap-2 text-body-sm font-semibold text-fg">
                      {u.label}
                      <Badge tone={STATE[u.state].tone}>{STATE[u.state].label}</Badge>
                    </p>
                    <p className="text-caption text-fg-muted">
                      Berlaku {u.validLabel} · {u.scans} pemindaian{u.revokedLabel ? ` · dicabut ${u.revokedLabel}` : ""}
                    </p>
                    <p className="truncate font-mono text-caption text-fg-muted">{u.link}</p>
                  </div>
                  {u.state !== "revoked" ? (
                    <div className="flex shrink-0 gap-2">
                      <CopyButton value={u.link} label="Salin link" copiedMessage="Link usher disalin. Kirim PIN secara terpisah." />
                      <Button variant="danger" size="sm" onClick={() => setRevoking(u)}>
                        <ShieldOff />
                        Cabut
                      </Button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          <p className="text-caption text-fg-muted">PIN hanya ditampilkan sekali saat dibuat dan disimpan dalam bentuk hash. Bila lupa, cabut akses lalu buat yang baru. Saat offline, satu pintu sebaiknya memakai satu perangkat.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Link Pantau Klien</CardTitle>
          <CardDescription>Lihat-saja: ringkasan dan daftar hadir real-time. Klien tidak bisa mengubah data.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {resultsLocked ? (
            <Banner tone="warning" title="Hasil ditahan">
              Selama pesanan belum lunas, link ini menampilkan pesan bahwa hasil terbuka setelah pelunasan.
            </Banner>
          ) : null}
          {client ? (
            <>
              <Field label="Link klien" helper={`Dibuat ${client.createdLabel}. Halaman klien dibangun di Tahap 4.`}>
                <div className="flex gap-2">
                  <Input readOnly value={client.link} onFocus={(e) => e.currentTarget.select()} />
                  <CopyButton value={client.link} label="Salin link klien" size="icon" className="size-11 shrink-0" copiedMessage="Link klien disalin." />
                </div>
              </Field>
              <div className="flex flex-col">
                <Checkbox
                  checked={client.hidePhone}
                  onChange={async (e) => {
                    const r = await updateClientAccess(client.id, { hidePhone: e.target.checked });
                    if (r.ok) notify.success(r.message);
                    else notify.error(r.message);
                  }}
                  label="Sembunyikan nomor WhatsApp tamu"
                  description="Disarankan. Klien hanya melihat nama, instansi, kategori, dan jam hadir."
                />
                <Checkbox
                  checked={client.canDownload}
                  onChange={async (e) => {
                    const r = await updateClientAccess(client.id, { canDownload: e.target.checked });
                    if (r.ok) notify.success(r.message);
                    else notify.error(r.message);
                  }}
                  label="Izinkan unduh laporan"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <ActionDialog trigger={<Button variant="secondary"><RefreshCw />Buat Ulang Link</Button>} title="Buat ulang link klien?" description="Link lama langsung tidak berlaku. Kirim link baru ke klien." icon={<RefreshCw />} confirmLabel="Buat Ulang" onSubmit={() => createClientAccess(eventId)} />
                <ActionDialog trigger={<Button variant="danger"><ShieldOff />Cabut Link</Button>} title="Cabut link klien?" description="Klien tidak bisa lagi membuka halaman pantau sampai link baru dibuat." icon={<ShieldOff />} confirmLabel="Cabut Link" confirmVariant="danger" onSubmit={() => updateClientAccess(client.id, { revoke: true })} />
              </div>
            </>
          ) : (
            <EmptyState
              compact
              icon={<Link2 />}
              title="Belum ada link klien"
              description="Buat link agar klien atau panitia bisa memantau kehadiran tanpa login."
              action={
                <Button
                  onClick={async () => {
                    const r = await createClientAccess(eventId);
                    if (r.ok) notify.success(r.message);
                    else notify.error(r.message);
                  }}
                >
                  Buat Link Klien
                </Button>
              }
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Form Walk-in Umum</CardTitle>
          <CardDescription>QR untuk dipajang di meja tamu (mode kiosk) bagi tamu tanpa undangan.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {walkin.enabled ? (
            <>
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                {/* eslint-disable-next-line @next/next/no-img-element -- PNG dinamis dari route handler admin */}
                <img src={`/api/admin/acara/${eventId}/walkin-qr`} alt="QR form walk-in" width={144} height={144} className="size-36 rounded-card border border-border bg-white p-2" />
                <div className="flex w-full flex-col gap-2">
                  <Field label="Link form walk-in">
                    <div className="flex gap-2">
                      <Input readOnly value={walkin.link} onFocus={(e) => e.currentTarget.select()} />
                      <CopyButton value={walkin.link} label="Salin link walk-in" size="icon" className="size-11 shrink-0" />
                    </div>
                  </Field>
                  <Button asChild variant="secondary" size="sm" className="w-fit">
                    <a href={`/api/admin/acara/${eventId}/walkin-qr?download=1`} download>
                      <Download />
                      Unduh QR untuk dicetak
                    </a>
                  </Button>
                </div>
              </div>
              <Field label="Link mode kiosk" helper="Buka di tablet meja tamu. Setelah tamu mengirim, form kembali kosong otomatis dalam 10 detik.">
                <div className="flex gap-2">
                  <Input readOnly value={walkin.kioskLink} onFocus={(e) => e.currentTarget.select()} />
                  <CopyButton value={walkin.kioskLink} label="Salin link kiosk" size="icon" className="size-11 shrink-0" />
                </div>
              </Field>
            </>
          ) : (
            <Banner tone="info" title="Form walk-in mandiri nonaktif">
              Aktifkan di menu Edit acara bila tamu tanpa undangan boleh mengisi sendiri.
            </Banner>
          )}
        </CardContent>
      </Card>

      <Dialog open={created !== null} onOpenChange={(o) => !o && setCreated(null)}>
        <DialogContent>
          <DialogHeader icon={<KeyRound />}>
            <DialogTitle>Akses usher siap</DialogTitle>
            <DialogDescription>Catat PIN sekarang. PIN tidak akan ditampilkan lagi. Kirim link dan PIN lewat pesan terpisah.</DialogDescription>
          </DialogHeader>
          {created ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col items-center gap-1 rounded-card bg-navy-900 py-5 text-white">
                <span className="text-caption text-white/75">PIN untuk {created.label}</span>
                <span className="font-mono text-[2rem] font-semibold tracking-[0.3em]" aria-label={`PIN ${created.pin.split("").join(" ")}`}>
                  {created.pin}
                </span>
              </div>
              <Field label="Link usher">
                <div className="flex gap-2">
                  <Input readOnly value={created.link} onFocus={(e) => e.currentTarget.select()} />
                  <CopyButton value={created.link} label="Salin link usher" size="icon" className="size-11 shrink-0" />
                </div>
              </Field>
            </div>
          ) : null}
          <DialogFooter>
            <CopyButton value={created?.pin ?? ""} label="Salin PIN" variant="secondary" size="md" copiedMessage="PIN disalin." />
            <Button onClick={() => setCreated(null)}>Sudah Saya Catat</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {revoking ? (
        <ActionDialog
          open
          onOpenChange={(o) => !o && setRevoking(null)}
          title={`Cabut akses ${revoking.label}?`}
          description="Perangkat ini langsung tidak bisa memindai. Data check-in yang sudah tercatat tetap tersimpan."
          icon={<ShieldOff />}
          confirmLabel="Cabut Akses"
          loadingLabel="Mencabut…"
          confirmVariant="danger"
          onSubmit={() => revokeUsherAccess(revoking.id)}
        />
      ) : null}
    </div>
  );
}
