"use client";

import { Info, Pause, Send } from "lucide-react";
import { useState } from "react";
import { AutoRefresh } from "@/components/admin/auto-refresh";
import { CopyButton } from "@/components/admin/copy-button";
import { ConfirmControls } from "@/components/send/confirm-controls";
import { formatCountdown, openChatAfterClaim, useNow, useTabId } from "@/components/send/send-helpers";
import { Badge, DeliveryStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Banner } from "@/components/ui/state";
import { notify } from "@/components/ui/toast";
import { ANTI_SCAM_ADVICE } from "@/config/whatsapp";
import { clientClaimAction, clientConfirmAction, clientResumeAction } from "@/lib/actions/send-queue";
import type { ClientSelfSend } from "@/lib/data/send-queue-repo";
import { FAIL_REASONS } from "@/lib/domain/send-queue";
import type { FailReason } from "@/lib/domain/types";

type Active = Extract<ClientSelfSend, { active: true }>;

/**
 * C13: klien mengirim sendiri dari HP lewat wa.me. Aturan jeda, batch, batas harian, dan jeda
 * otomatis saat gagal beruntun sama dengan tim (F-WAQ-42). Sistem tidak mengirim apa pun.
 */
export function SelfSend({ data }: { data: Active }) {
  const now = useNow(data.nowIso);
  const tabId = useTabId();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | "claim" | "confirm">(null);
  const [failOpen, setFailOpen] = useState(false);
  const [fallback, setFallback] = useState<string | null>(null);
  const me = `klien#${tabId}`;
  const pending = data.rows.filter((r) => r.status === "pending");
  const row = data.rows.find((r) => r.id === activeId) ?? pending.find((r) => r.lockedBy === me) ?? pending[0] ?? null;
  const active = Boolean(row && row.status === "pending" && (row.id === activeId || row.lockedBy === me));
  const block = data.pacing.block;
  const until = block && (block.kind === "delay" || block.kind === "break") ? Date.parse(block.until) - now : 0;
  const blocked = Boolean(block && (block.kind === "paused" || block.kind === "daily_limit" || until > 0));
  const s = data.summary;

  async function kirim() {
    if (!row || blocked || busy) return;
    setBusy("claim");
    setFallback(null);
    const res = await openChatAfterClaim(() => clientClaimAction({ orderId: data.order.id, recipientId: row.id, tabId }));
    setBusy(null);
    if (!res.ok) return notify.error(res.message);
    setActiveId(row.id);
    if (!res.opened) setFallback(res.link);
  }
  async function confirm(outcome: "sent" | "failed", reason: FailReason | null, note: string) {
    if (!row) return;
    setBusy("confirm");
    const res = await clientConfirmAction({ orderId: data.order.id, recipientId: row.id, tabId, outcome, reason, note });
    setBusy(null);
    if (!res.ok) return notify.error(res.message);
    notify.success(res.message);
    setActiveId(null);
    setFailOpen(false);
    setFallback(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <AutoRefresh intervalMs={10_000} />
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Tile label="Bagian Anda" value={s.total} />
        <Tile label="Belum" value={s.pending} />
        <Tile label="Terkirim" value={s.sent} />
        <Tile label="Gagal" value={s.failed + s.needsFix} />
      </dl>
      <p className="text-body-sm text-fg-muted">
        Hari ini {data.pacing.dailySent}/{data.pacing.dailyLimit} pesan dari nomor Anda · batch {data.pacing.pace.batchNo}: {data.pacing.pace.batchCount}/{data.rules.batchSize}
      </p>
      {data.warnings.map((w) => (
        <Banner key={w} tone="warning">
          {w}
        </Banner>
      ))}
      {block?.kind === "paused" ? (
        <Banner tone="danger" icon={<Pause />} title="Pengiriman dijeda">
          <p>Beberapa pesan gagal berturut-turut. Periksa apakah WhatsApp Anda menampilkan peringatan pembatasan, dan periksa nomor-nomor terakhir.</p>
          <div className="mt-2">
            <Button
              size="sm"
              onClick={async () => {
                const res = await clientResumeAction({ orderId: data.order.id });
                if (res.ok) notify.success(res.message);
                else notify.error(res.message);
              }}
            >
              Sudah saya periksa, lanjutkan
            </Button>
          </div>
        </Banner>
      ) : block?.kind === "daily_limit" ? (
        <Banner tone="warning" title="Batas harian tercapai">
          Lanjutkan besok agar akun WhatsApp Anda tetap aman.
        </Banner>
      ) : data.pacing.dailyWarning ? (
        <Banner tone="warning">Mendekati batas harian pesan.</Banner>
      ) : null}

      <Card className="border-gold-500/60">
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            {active ? "Sudah terkirim?" : "Kirim berikutnya"}
            {row?.kind === "reminder" ? <Badge tone="gold">Pengingat</Badge> : null}
          </CardTitle>
          <CardDescription>
            {active
              ? "Tekan kirim di WhatsApp, lalu kembali ke halaman ini dan pilih hasilnya."
              : block?.kind === "break" && until > 0
                ? `Istirahat sebentar: ${formatCountdown(until)}`
                : block?.kind === "delay" && until > 0
                  ? `Tunggu ${formatCountdown(until)} sebelum pesan berikutnya`
                  : "Tekan Buka WhatsApp. Pesan sudah terisi; Anda hanya perlu menekan kirim."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {!row ? (
            <p className="text-body-sm text-fg-muted">Semua undangan bagian Anda sudah diproses. Terima kasih!</p>
          ) : (
            <>
              <div>
                <p className="text-body font-semibold text-fg">{row.name}</p>
                <p className="text-body-sm text-fg-muted">{row.phoneLabel}</p>
              </div>
              <details className="rounded-input bg-gray-50 p-3">
                <summary className="flex min-h-11 cursor-pointer items-center text-body-sm font-semibold text-fg">Lihat isi pesan</summary>
                <p className="mt-2 whitespace-pre-wrap text-body-sm text-fg-body [overflow-wrap:anywhere]">{row.text}</p>
                <div className="mt-2">
                  <CopyButton value={row.text} label="Salin teks" copiedMessage="Teks disalin." />
                </div>
              </details>
              {fallback ? (
                <Button asChild variant="secondary">
                  <a href={fallback} target="digivit-wa" rel="noopener">
                    Buka WhatsApp
                  </a>
                </Button>
              ) : null}
              {active ? (
                <ConfirmControls disabled={false} busy={busy === "confirm"} failOpen={failOpen} setFailOpen={setFailOpen} onConfirm={confirm} />
              ) : (
                <Button size="lg" onClick={kirim} loading={busy === "claim"} disabled={blocked} fullWidth>
                  <Send aria-hidden /> Buka WhatsApp
                </Button>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Daftar tamu bagian Anda</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col divide-y divide-border">
            {data.rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0">
                  <span className="block text-body-sm font-semibold text-fg">{r.name}</span>
                  <span className="block text-caption text-fg-muted">
                    {r.phoneLabel}
                    {r.failReason ? ` · ${FAIL_REASONS[r.failReason]}` : ""}
                  </span>
                </span>
                <DeliveryStatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Banner tone="info" icon={<Info />} title="Tips agar aman">
        <ul className="mt-1 list-disc pl-5">
          {ANTI_SCAM_ADVICE.slice(0, 3).map((a) => (
            <li key={a.title}>{a.title}.</li>
          ))}
          <li>Jangan mengirim terlalu cepat. Ikuti jeda yang ditampilkan.</li>
        </ul>
      </Banner>
    </div>
  );
}

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col rounded-card border border-border bg-surface px-3 py-2">
      <dt className="text-caption text-fg-muted">{label}</dt>
      <dd className="text-h4 font-semibold tabular-nums text-fg">{value}</dd>
    </div>
  );
}
