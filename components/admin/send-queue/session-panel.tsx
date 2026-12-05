"use client";

import { CalendarClock, Laptop, LogOut, Pause, Play, ShieldAlert, Unlock } from "lucide-react";
import { useState } from "react";
import { ActionDialog } from "@/components/admin/action-dialog";
import { CopyButton } from "@/components/admin/copy-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox, Field, Input } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";
import { notify } from "@/components/ui/toast";
import { LINKING_GUIDE_TEXT } from "@/config/whatsapp";
import { endSessionAction, resumeSessionAction, scheduleSessionAction, startSessionAction, unlockDailyAction } from "@/lib/actions/send-queue";
import type { QueueBoard } from "@/lib/data/send-queue-repo";
import { fromLocalInput } from "@/lib/domain/dates";
import { SESSION_MAX_HOURS } from "@/lib/domain/send-queue";
import { formatDate, formatTime } from "@/lib/format";
import { formatCountdown } from "@/components/send/send-helpers";

const at = (iso: string | null, tz: QueueBoard["event"]["timezone"]) => (iso ? `${formatDate(new Date(iso), tz)}, ${formatTime(new Date(iso), tz)}` : "—");

/** F-WAQ-30..34: sesi kirim = satu penautan WhatsApp Web klien ke satu perangkat Digivit. */
export function SessionPanel({ board, now }: { board: QueueBoard; now: number }) {
  const tz = board.event.timezone;
  const s = board.session;
  if (s) return <RunningSession board={board} now={now} />;
  return <StartSession board={board} tz={tz} />;
}

function StartSession({ board, tz }: { board: QueueBoard; tz: QueueBoard["event"]["timezone"] }) {
  const [device, setDevice] = useState(board.scheduledSessions[0]?.deviceLabel ?? "");
  const [linked, setLinked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [when, setWhen] = useState("");

  async function start() {
    setBusy(true);
    const res = await startSessionAction({ eventId: board.event.id, deviceLabel: device, linkedConfirmed: linked as true });
    setBusy(false);
    if (res.ok) notify.success(res.message);
    else {
      setErrors(res.fieldErrors ?? {});
      notify.error(res.message);
    }
  }
  async function schedule() {
    const iso = when ? fromLocalInput(when, tz) : null;
    if (!iso) return setErrors({ scheduledAt: "Pilih tanggal dan jam." });
    setBusy(true);
    const res = await scheduleSessionAction({ eventId: board.event.id, scheduledAt: iso, deviceLabel: device });
    setBusy(false);
    if (res.ok) {
      notify.success(res.message);
      setWhen("");
    } else {
      setErrors(res.fieldErrors ?? {});
      notify.error(res.message);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Laptop aria-hidden className="size-5" /> Sesi kirim
        </CardTitle>
        <CardDescription>
          Klien memindai QR WhatsApp Web di perangkat Digivit (tatap muka atau video call). Mulai sesi setelah WhatsApp klien tertaut. Satu perangkat hanya untuk satu klien dalam satu waktu.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {board.scheduledSessions.length ? (
          <ul className="flex flex-col gap-1 text-body-sm">
            {board.scheduledSessions.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-2">
                <Badge tone="info">Terjadwal</Badge> {at(x.scheduledAt, tz)} · {x.deviceLabel}
              </li>
            ))}
          </ul>
        ) : null}
        <Field label="Nama perangkat / profil browser" required error={errors.deviceLabel} helper="Mis. Laptop Digivit 1. Dipakai untuk mencegah satu perangkat menautkan dua klien sekaligus.">
          <Input value={device} onChange={(e) => setDevice(e.target.value)} list="dgv-devices" maxLength={60} />
        </Field>
        <datalist id="dgv-devices">
          {board.deviceLabels.map((d) => (
            <option key={d} value={d} />
          ))}
        </datalist>
        <Checkbox checked={linked} onChange={(e) => setLinked(e.target.checked)} label="WhatsApp klien sudah tertaut di perangkat ini (klien sudah memindai QR)." />
        {errors.linkedConfirmed ? <p className="text-caption text-danger-fg">{errors.linkedConfirmed}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button onClick={start} loading={busy} disabled={!linked || !device.trim()}>
            <Play aria-hidden /> Mulai sesi
          </Button>
          <CopyButton value={LINKING_GUIDE_TEXT} label="Salin panduan penautan untuk klien" copiedMessage="Panduan penautan disalin." />
        </div>
        <details className="rounded-card border border-border p-3">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-body-sm font-semibold text-fg">
            <CalendarClock aria-hidden className="size-4" /> Jadwalkan sesi
          </summary>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end">
            <Field label="Tanggal & jam (waktu acara)" error={errors.scheduledAt} className="flex-1">
              <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
            </Field>
            <Button variant="secondary" onClick={schedule} loading={busy} disabled={!device.trim()}>
              Simpan jadwal
            </Button>
          </div>
        </details>
      </CardContent>
    </Card>
  );
}

function RunningSession({ board, now }: { board: QueueBoard; now: number }) {
  const s = board.session!;
  const tz = board.event.timezone;
  const block = board.pacing.block;
  const eff = board.queue!.effective;
  const [check, setCheck] = useState({ loggedOut: false, clientConfirmed: false, profileCleaned: false });
  const until = block && (block.kind === "break" || block.kind === "delay") ? Date.parse(block.until) - now : 0;
  const durMin = s.startedAt ? Math.floor((now - Date.parse(s.startedAt)) / 60_000) : 0;

  return (
    <Card className="border-navy-900/20">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle className="flex flex-wrap items-center gap-2">
            <Laptop aria-hidden className="size-5" /> {s.deviceLabel}
            <Badge tone="info">Sesi berjalan</Badge>
          </CardTitle>
          <CardDescription>
            {s.operator} · mulai {at(s.startedAt, tz)} · {Math.floor(durMin / 60)} j {durMin % 60} m
          </CardDescription>
        </div>
        <ActionDialog
          trigger={
            <Button variant="secondary">
              <LogOut aria-hidden /> Akhiri sesi
            </Button>
          }
          title="Akhiri sesi & logout"
          description="Sesi hanya bisa ditutup setelah WhatsApp Web di perangkat ini logout dan klien memastikannya di HP."
          confirmLabel="Tutup sesi"
          onSubmit={() => endSessionAction({ eventId: board.event.id, ...check })}
        >
          <div className="flex flex-col">
            <Checkbox checked={check.loggedOut} onChange={(e) => setCheck({ ...check, loggedOut: e.target.checked })} label="WhatsApp Web sudah logout di perangkat ini." />
            <Checkbox checked={check.clientConfirmed} onChange={(e) => setCheck({ ...check, clientConfirmed: e.target.checked })} label="Klien sudah memastikan di HP: Perangkat Tertaut tidak lagi memuat perangkat Digivit." />
            <Checkbox checked={check.profileCleaned} onChange={(e) => setCheck({ ...check, profileCleaned: e.target.checked })} label="Tab WhatsApp ditutup dan data situs profil browser dibersihkan." />
          </div>
        </ActionDialog>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <dl className="grid grid-cols-2 gap-3 text-body-sm sm:grid-cols-4">
          <Stat label="Terkirim sesi ini" value={s.sentCount} />
          <Stat label="Gagal sesi ini" value={s.failedCount} />
          <Stat label={`Batch ${s.pace.batchNo}`} value={`${s.pace.batchCount}/${eff.batchSize}`} />
          <Stat label="Hari ini (nomor klien)" value={`${board.pacing.dailySent}/${board.pacing.dailyLimit}`} />
        </dl>
        {s.overdue ? (
          <Banner tone="warning" icon={<ShieldAlert />} title={`Sesi sudah lebih dari ${SESSION_MAX_HOURS} jam atau melewati tengah malam`}>
            Akhiri sesi dan logout. Lanjutkan dengan sesi baru bila perlu.
          </Banner>
        ) : null}
        {block?.kind === "paused" ? (
          <Banner tone="danger" icon={<Pause />} title="Sesi dijeda otomatis">
            <p>{s.pausedReason}</p>
            <p>Periksa WhatsApp klien (apakah ada peringatan pembatasan) dan beberapa nomor terakhir.</p>
            <div className="mt-2">
              <ActionDialog
                trigger={<Button size="sm">Lanjutkan sesi</Button>}
                title="Lanjutkan sesi"
                description="Tulis hasil pemeriksaan. Tercatat di log aktivitas."
                confirmLabel="Lanjutkan"
                note={{ label: "Hasil pemeriksaan", required: true, placeholder: "Mis. akun klien normal, 5 nomor memang tidak terdaftar." }}
                onSubmit={(note) => resumeSessionAction({ eventId: board.event.id, note })}
              />
            </div>
          </Banner>
        ) : block?.kind === "daily_limit" ? (
          <Banner tone="warning" icon={<Unlock />} title={`Batas harian ${block.limit} pesan tercapai`}>
            <p>Lanjutkan besok agar akun klien tetap aman{board.estimateDays > 1 ? ` (perkiraan sisa ${board.estimateDays} hari kirim)` : ""}.</p>
            <div className="mt-2">
              <ActionDialog
                trigger={
                  <Button size="sm" variant="secondary">
                    Buka kunci hari ini
                  </Button>
                }
                title="Buka kunci batas harian"
                description="Menambah risiko pembatasan akun klien. Hanya untuk kebutuhan mendesak; alasan tercatat."
                confirmLabel="Buka kunci"
                confirmVariant="danger"
                note={{ label: "Alasan", required: true }}
                onSubmit={(note) => unlockDailyAction({ eventId: board.event.id, reason: note })}
              />
            </div>
          </Banner>
        ) : block?.kind === "break" ? (
          <Banner tone="info" title={`Istirahat antar batch · ${formatCountdown(until)}`}>
            Batch {s.pace.batchNo - 1} selesai. Kirim berikutnya bisa setelah hitung mundur.
          </Banner>
        ) : null}
        {board.pacing.dailyWarning ? (
          <Banner tone="warning" title="Mendekati batas harian">
            Sudah {board.pacing.dailySent} dari {board.pacing.dailyLimit} pesan hari ini.
          </Banner>
        ) : null}
        {board.pacing.unlocked ? <p className="text-caption text-warning-fg">Batas harian dibuka admin untuk hari ini.</p> : null}
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col rounded-input bg-gray-50 px-3 py-2">
      <dt className="text-caption text-fg-muted">{label}</dt>
      <dd className="text-body font-semibold tabular-nums text-fg">{value}</dd>
    </div>
  );
}
