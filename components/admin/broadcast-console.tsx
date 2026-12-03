"use client";

import { CalendarClock, Download, Lock, MessageCircle, RotateCcw, Send, SearchX, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { BroadcastStatusBadge, DeliveryStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";
import { sendBroadcast } from "@/lib/actions/admin";
import { formatPhone, waMeLink } from "@/lib/domain/phone";
import type { EventTimezone } from "@/lib/format";
import { fillMessage } from "@/lib/messaging/template";
import type { BroadcastStatus, DeliveryStatus } from "@/lib/status";
import { cn } from "@/lib/utils";
import { ActionDialog } from "./action-dialog";

type Row = { id: string; name: string; phone: string | null; link: string; delivery: { status: DeliveryStatus; error: string | null } | null };
type History = { id: string; status: BroadcastStatus; createdBy: string; createdLabel: string; scheduledLabel: string | null; count: number; failed: number };
type RowState = "no_phone" | "not_sent" | DeliveryStatus;

const VARS = ["{nama}", "{link}", "{acara}", "{tanggal}"] as const;

function stateOf(r: Row): RowState {
  if (!r.phone) return "no_phone";
  return r.delivery?.status ?? "not_sent";
}

export function BroadcastConsole({
  eventId,
  timezone,
  eventName,
  eventDateLabel,
  eligibility,
  orderId,
  provider,
  rows,
  initialBody,
  history,
}: {
  eventId: string;
  timezone: EventTimezone;
  eventName: string;
  eventDateLabel: string;
  eligibility: { ok: true } | { ok: false; reason: string };
  orderId: string | null;
  provider: { name: string; isMock: boolean };
  rows: Row[];
  initialBody: string;
  history: History[];
}) {
  const [body, setBody] = useState(initialBody);
  const [when, setWhen] = useState<"now" | "schedule">("now");
  const [scheduledAtLocal, setScheduledAtLocal] = useState("");
  const [filter, setFilter] = useState<RowState | "all">("all");
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});

  const counts = useMemo(() => {
    const c = { total: rows.length, ready: 0, processing: 0, success: 0, failed: 0, notSent: 0, noPhone: 0 };
    for (const r of rows) {
      const s = stateOf(r);
      if (s === "no_phone") c.noPhone++;
      else if (s === "not_sent") {
        c.notSent++;
        c.ready++;
      } else if (s === "queued") c.processing++;
      else if (s === "failed") c.failed++;
      else c.success++;
    }
    return c;
  }, [rows]);

  const sample = rows.find((r) => r.phone) ?? rows[0];
  const preview = fillMessage(body, { nama: sample?.name ?? "Nama Tamu", link: sample?.link ?? "https://…", acara: eventName, tanggal: eventDateLabel });
  const missingLink = !body.includes("{link}");
  const blocked = !eligibility.ok;
  const filtered = filter === "all" ? rows : rows.filter((r) => stateOf(r) === filter);

  const columns: Column<Row>[] = [
    { id: "name", header: "Tamu", sortValue: (r) => r.name, cell: (r) => <span className="font-semibold text-fg">{r.name}</span> },
    { id: "phone", header: "WhatsApp", sortValue: (r) => r.phone ?? "", cell: (r) => <span className="tabular-nums">{r.phone ? formatPhone(r.phone) : <span className="text-fg-muted">Tidak ada nomor</span>}</span> },
    {
      id: "status",
      header: "Status kirim",
      sortValue: (r) => stateOf(r),
      cell: (r) => (
        <span className="flex flex-col items-start gap-0.5">
          {r.delivery ? <DeliveryStatusBadge status={r.delivery.status} /> : <span className="text-caption text-fg-muted">{r.phone ? "Belum dikirim" : "Tidak bisa dikirim"}</span>}
          {r.delivery?.error ? <span className="text-caption text-danger-fg">{r.delivery.error}</span> : null}
        </span>
      ),
    },
  ];

  const message = (r: Row) => fillMessage(body, { nama: r.name, link: r.link, acara: eventName, tanggal: eventDateLabel });

  return (
    <div className="flex flex-col gap-6">
      {blocked ? (
        <Banner tone="warning" icon={<Lock />} title="Broadcast belum bisa dikirim">
          {eligibility.reason}{" "}
          {orderId ? (
            <Link href={`/admin/pesanan/${orderId}`} className="font-semibold underline underline-offset-4">
              Buka pesanan
            </Link>
          ) : null}
        </Banner>
      ) : null}
      {provider.isMock ? (
        <Banner tone="info" title="Mode DEMO: pesan tidak benar-benar dikirim">
          Penyedia WhatsApp belum diputuskan. Pengiriman memakai {provider.name}; status hanya sampai “Terkirim” karena tidak ada konfirmasi nyata dari WhatsApp.
        </Banner>
      ) : null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[
          { l: "Total penerima", v: counts.total, f: "all" as const },
          { l: "Siap dikirim", v: counts.ready, f: "not_sent" as const },
          { l: "Sedang diproses", v: counts.processing, f: "queued" as const },
          { l: "Berhasil", v: counts.success, f: null },
          { l: "Gagal", v: counts.failed, f: "failed" as const },
          { l: "Tanpa nomor WA", v: counts.noPhone, f: "no_phone" as const },
        ].map((s) => (
          <button
            key={s.l}
            type="button"
            disabled={!s.f}
            onClick={() => s.f && setFilter(s.f)}
            className={cn(
              "focus-ring flex min-h-11 flex-col items-start gap-1 rounded-card border bg-surface p-4 text-left shadow-card disabled:cursor-default",
              s.f && filter === s.f ? "border-navy-900" : "border-border",
              s.f && "hover:border-border-strong",
            )}
          >
            <span className="text-caption text-fg-muted">{s.l}</span>
            <span className={cn("text-h4 font-semibold tabular-nums", s.l === "Gagal" && s.v ? "text-danger-fg" : "text-fg")}>{s.v}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card>
          <CardHeader>
            <CardTitle>Pesan Undangan</CardTitle>
            <CardDescription>Template pesan harus disetujui penyedia WhatsApp sebelum dipakai di produksi. Variabel diganti otomatis per tamu.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-caption text-fg-muted">Sisipkan:</span>
              {VARS.map((v) => (
                <Button key={v} variant="secondary" size="sm" className="font-mono" onClick={() => setBody((b) => `${b}${b.endsWith(" ") || b.endsWith("\n") ? "" : " "}${v}`)}>
                  {v}
                </Button>
              ))}
            </div>
            <Field label="Isi pesan" required hint={`${body.length}/1000`} error={missingLink ? "Pesan wajib memuat {link} agar tamu menerima link pribadinya." : fieldErr.body}>
              <Textarea rows={9} value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} />
            </Field>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-body-sm font-semibold text-fg">Waktu kirim</legend>
              <div className="flex flex-wrap gap-2">
                {(["now", "schedule"] as const).map((w) => (
                  <label key={w} className={cn("flex min-h-11 cursor-pointer items-center gap-2 rounded-button border px-4 text-body-sm font-medium", when === w ? "border-navy-900 bg-navy-900/[0.04]" : "border-border")}>
                    <input type="radio" name="when" checked={when === w} onChange={() => setWhen(w)} className="size-4 accent-navy-900" />
                    {w === "now" ? "Kirim sekarang" : "Jadwalkan"}
                  </label>
                ))}
              </div>
              {when === "schedule" ? (
                <Field label="Tanggal & jam kirim" required error={fieldErr.scheduledAtLocal} helper="Mengikuti zona waktu acara. Pengirim terjadwal (antrean) aktif setelah integrasi penyedia.">
                  <Input type="datetime-local" value={scheduledAtLocal} onChange={(e) => setScheduledAtLocal(e.target.value)} className="sm:w-72" />
                </Field>
              ) : null}
            </fieldset>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <ActionDialog
                trigger={
                  <Button disabled={blocked || missingLink || counts.ready === 0 || (when === "schedule" && !scheduledAtLocal)}>
                    {when === "now" ? <Send /> : <CalendarClock />}
                    {when === "now" ? `Kirim ke ${counts.ready} Tamu` : `Jadwalkan untuk ${counts.ready} Tamu`}
                  </Button>
                }
                title={when === "now" ? `Kirim undangan ke ${counts.ready} tamu?` : `Jadwalkan undangan untuk ${counts.ready} tamu?`}
                description={
                  <>
                    Setiap tamu menerima link pribadinya. Tamu yang sudah berhasil dikirimi tidak dikirimi ulang.
                    {counts.noPhone ? ` ${counts.noPhone} tamu tanpa nomor WhatsApp tidak ikut dikirim.` : ""} Pesan yang sudah terkirim tidak bisa ditarik.
                  </>
                }
                icon={<Send />}
                confirmLabel={when === "now" ? "Ya, Kirim Sekarang" : "Ya, Jadwalkan"}
                loadingLabel="Memproses…"
                onSubmit={async () => {
                  const r = await sendBroadcast({ eventId, body, mode: "new", scheduledAtLocal: when === "schedule" ? scheduledAtLocal : "", timezone });
                  setFieldErr(r.ok ? {} : r.fieldErrors ?? {});
                  return r;
                }}
              >
                <div className="rounded-card bg-gray-50 p-3 text-caption text-fg-body">
                  <p className="mb-1 font-semibold text-fg">Contoh untuk {sample?.name}:</p>
                  <p className="line-clamp-4 whitespace-pre-line">{preview}</p>
                </div>
              </ActionDialog>
              <ActionDialog
                trigger={
                  <Button variant="secondary" disabled={blocked || counts.failed === 0 || missingLink}>
                    <RotateCcw />
                    Kirim Ulang yang Gagal ({counts.failed})
                  </Button>
                }
                title={`Kirim ulang ke ${counts.failed} tamu yang gagal?`}
                description="Periksa dulu nomor tamu yang gagal karena nomor tidak terdaftar; kirim ulang tidak akan berhasil sebelum nomornya diperbaiki."
                icon={<RotateCcw />}
                confirmLabel="Kirim Ulang"
                loadingLabel="Mengirim…"
                onSubmit={() => sendBroadcast({ eventId, body, mode: "retry", scheduledAtLocal: "", timezone })}
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-2">
          <p className="text-caption font-semibold text-fg-muted">Pratinjau pesan WhatsApp</p>
          <div className="rounded-card-lg bg-wa-wallpaper p-4">
            <div className="ml-auto max-w-[95%] rounded-[12px] rounded-tr-[4px] bg-wa-bubble px-3 py-2 text-body-sm text-wa-ink shadow-card">
              <p className="whitespace-pre-line [overflow-wrap:anywhere]">{preview}</p>
              <p className="mt-1 text-right text-[11px] text-wa-meta">10.00 ✓✓</p>
            </div>
          </div>
          <p className="text-caption text-fg-muted">Contoh memakai tamu “{sample?.name ?? "—"}”. Warna latar meniru tampilan WhatsApp agar mudah dikenali.</p>
        </div>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="mb-4 flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h3 className="text-h4 text-fg">Status per Tamu</h3>
            <p className="text-body-sm text-fg-muted">Cadangan bila layanan pesan bermasalah: kirim manual lewat wa.me per tamu atau unduh CSV.</p>
          </div>
          <Button asChild variant="secondary">
            <a href={`/api/admin/acara/${eventId}/ekspor?format=csv&source=invited`} download>
              <Download />
              Unduh CSV wa.me
            </a>
          </Button>
        </div>
        <DataTable
          caption="Status kirim per tamu"
          rows={filtered}
          columns={columns}
          rowKey={(r) => r.id}
          pageSize={15}
          searchText={(r) => `${r.name} ${r.phone ?? ""}`}
          searchPlaceholder="Cari tamu"
          toolbar={
            <Field label="Status" className="sm:w-52">
              <Select value={filter} onChange={(e) => setFilter(e.target.value as RowState | "all")}>
                <option value="all">Semua</option>
                <option value="not_sent">Belum dikirim</option>
                <option value="queued">Antre</option>
                <option value="sent">Terkirim</option>
                <option value="delivered">Diterima</option>
                <option value="read">Dibaca</option>
                <option value="failed">Gagal</option>
                <option value="no_phone">Tanpa nomor WA</option>
              </Select>
            </Field>
          }
          rowActions={(r) =>
            r.phone ? (
              <DropdownMenuItem asChild>
                <a href={waMeLink(r.phone, message(r))} target="_blank" rel="noreferrer">
                  <MessageCircle />
                  Kirim manual (wa.me)
                </a>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem disabled>Tidak ada nomor WhatsApp</DropdownMenuItem>
            )
          }
          mobileCard={(r) => (
            <div className="flex flex-col gap-1.5">
              <span className="font-semibold text-fg">{r.name}</span>
              <span className="text-caption tabular-nums text-fg-muted">{r.phone ? formatPhone(r.phone) : "Tidak ada nomor"}</span>
              <span className="flex flex-wrap items-center gap-2">
                {r.delivery ? <DeliveryStatusBadge status={r.delivery.status} /> : <span className="text-caption text-fg-muted">Belum dikirim</span>}
                {r.delivery?.error ? <span className="text-caption text-danger-fg">{r.delivery.error}</span> : null}
              </span>
            </div>
          )}
          empty={
            filter === "all" ? (
              <EmptyState compact icon={<Send />} title="Belum ada tamu undangan" description="Tambahkan tamu di tab Tamu terlebih dahulu." />
            ) : (
              <EmptyState compact icon={<SearchX />} title="Tidak ada tamu dengan status ini" description="Pilih status lain." action={<Button variant="secondary" onClick={() => setFilter("all")}>Tampilkan semua</Button>} />
            )
          }
          noResults={(q) => <EmptyState compact icon={<SearchX />} title="Tamu tidak ditemukan" description={`Tidak ada tamu yang cocok dengan “${q}”.`} />}
        />
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat Broadcast</CardTitle>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-body-sm text-fg-muted">Belum pernah ada broadcast untuk acara ini.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {history.map((h) => (
                <li key={h.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="flex flex-wrap items-center gap-2 text-body-sm">
                    <BroadcastStatusBadge status={h.status} />
                    <span className="font-semibold text-fg">{h.count} penerima</span>
                    {h.failed ? (
                      <span className="flex items-center gap-1 text-caption text-danger-fg">
                        <TriangleAlert aria-hidden className="size-3.5" />
                        {h.failed} gagal
                      </span>
                    ) : null}
                  </span>
                  <span className="text-caption text-fg-muted">
                    {h.scheduledLabel ? `Dijadwalkan ${h.scheduledLabel} · ` : ""}dibuat {h.createdLabel} oleh {h.createdBy}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
