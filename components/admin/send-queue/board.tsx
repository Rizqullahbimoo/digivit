"use client";

import { CircleCheck, Download, Ellipsis, FileSignature, Info, Lock, MessageCircle, Monitor, Search, Send, Smartphone, TriangleAlert, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { ActionDialog } from "@/components/admin/action-dialog";
import { AutoRefresh } from "@/components/admin/auto-refresh";
import { CopyButton } from "@/components/admin/copy-button";
import { ConfirmControls } from "@/components/send/confirm-controls";
import { formatCountdown, openChatAfterClaim, shortcutAllowed, useNow, useSendMode, useTabId } from "@/components/send/send-helpers";
import { Badge, DeliveryStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";
import { notify } from "@/components/ui/toast";
import {
  assignAction,
  claimAction,
  confirmAction,
  correctPhoneAction,
  markDistributedAction,
  mergeAction,
  requestCorrectionAction,
  resendAction,
  setSalutationAction,
  splitAction,
} from "@/lib/actions/send-queue";
import type { QueueBoard, QueueRowView } from "@/lib/data/send-queue-repo";
import { FAIL_REASONS, SALUTATIONS, type SendMode } from "@/lib/domain/send-queue";
import type { FailReason } from "@/lib/domain/types";
import { TZ_SHORT } from "@/lib/domain/labels";
import { formatDate, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SessionPanel } from "./session-panel";
import { CreateQueuePanel, RulesPanel, TextPanel } from "./setup-panels";

type Filter = "all" | "pending" | "sent" | "failed" | "needs_fix" | "client";
const PAGE = 100;

/**
 * A20 Antrian Kirim. Dipakai berdampingan dengan WhatsApp Web (setengah layar): satu kolom,
 * kartu "kirim berikutnya" di atas, pintasan K (kirim) / T (terkirim) / G (gagal).
 */
export function SendQueueBoard({ board, appHost }: { board: QueueBoard; appHost: string }) {
  const now = useNow(board.nowIso);
  const tabId = useTabId();
  const [mode, changeMode] = useSendMode();

  const s = board.summary;
  const q = board.queue;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AutoRefresh intervalMs={5_000} />
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Cara membuka chat" className="flex rounded-button border border-border p-0.5">
            <ModeButton active={mode === "web"} onClick={() => changeMode("web")} icon={<Monitor aria-hidden />} label="WhatsApp Web" />
            <ModeButton active={mode === "mobile"} onClick={() => changeMode("mobile")} icon={<Smartphone aria-hidden />} label="HP (wa.me)" />
          </div>
          {q ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="sm">
                  <Download aria-hidden /> Ekspor
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <a href={`/api/admin/acara/${board.event.id}/antrian?format=xlsx`}>Excel (.xlsx)</a>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <a href={`/api/admin/acara/${board.event.id}/antrian?format=csv`}>CSV</a>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </div>

      <Banner tone="info" icon={<Info />}>
        Pengiriman semi-manual: operator menekan kirim sendiri di WhatsApp. Sistem tidak mengirim otomatis dan tidak membaca isi WhatsApp. &quot;Terkirim&quot; berarti dikonfirmasi operator.
      </Banner>
      {!board.eligibility.ok ? (
        <Banner tone="warning" icon={<Lock />} title="Antrian belum bisa dikirim">
          {board.eligibility.reason}
        </Banner>
      ) : !board.textApproved ? (
        <Banner tone="warning" icon={<MessageCircle />} title="Teks undangan WhatsApp belum disetujui">
          Setujui teks pilihan klien di{" "}
          {board.order ? (
            <Link className="font-semibold underline" href={`/admin/pesanan/${board.order.id}#teks-wa`}>
              halaman pesanan {board.order.orderNumber}
            </Link>
          ) : (
            "halaman pesanan"
          )}
          .
        </Banner>
      ) : null}
      {board.warnings.map((w) => (
        <Banner key={w} tone="warning" icon={<TriangleAlert />}>
          {w}
        </Banner>
      ))}

      {q ? (
        <dl className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          <Tile label="Total" value={s.total} />
          <Tile label="Belum" value={s.pending} />
          <Tile label="Terkirim" value={s.sent} tone="success" />
          <Tile label="Gagal" value={s.failed} tone={s.failed ? "danger" : undefined} />
          <Tile label="Perlu perbaikan" value={s.needsFix} tone={s.needsFix ? "warning" : undefined} />
          <Tile label="Sudah membuka" value={s.opened} hint="RSVP/check-in" />
        </dl>
      ) : null}

      {q && board.pacing.quota ? <QuotaCard board={board} /> : null}
      {q && board.order && board.order.clause.kind === "none" ? (
        <Banner tone="warning" icon={<FileSignature />} title="Belum ada catatan persetujuan klausul pengiriman WhatsApp">
          Klien pesanan ini belum menyetujui klausul lewat portal.{" "}
          <Link className="font-semibold underline" href={`/admin/pesanan/${board.order.id}#klausul-wa`}>
            Catat persetujuan
          </Link>{" "}
          sebelum menautkan WhatsApp klien.
        </Banner>
      ) : null}
      {q && board.eligibility.ok ? <SessionPanel board={board} now={now} /> : null}
      {q && board.session ? <CurrentSend board={board} now={now} tabId={tabId} mode={mode} /> : null}
      {board.canMarkDistributed ? (
        <Banner tone="success" icon={<CircleCheck />} title="Semua tamu sudah terkirim. Tandai Disebar?">
          <p>
            Tidak ada lagi tamu berstatus Belum ({s.sent} terkirim{s.failed ? `, ${s.failed} gagal` : ""}{s.needsFix ? `, ${s.needsFix} perlu perbaikan` : ""}). Status pesanan tidak berubah otomatis; tunda dulu bila masih ada tamu tambahan.
          </p>
          <div className="mt-2">
            <ActionDialog
              trigger={<Button size="sm">Tandai Disebar</Button>}
              title="Tandai pesanan Disebar"
              description={`${s.sent} terkirim, ${s.failed} gagal, ${s.needsFix} perlu perbaikan. Status pesanan berubah menjadi Disebar.`}
              confirmLabel="Tandai Disebar"
              onSubmit={() => markDistributedAction({ eventId: board.event.id })}
            />
          </div>
        </Banner>
      ) : null}

      {board.eligibility.ok && board.textApproved && board.notInQueue.length ? <CreateQueuePanel board={board} /> : null}
      {q ? <QueueTable board={board} /> : !board.eligibility.ok || !board.textApproved ? (
        <Card>
          <EmptyState icon={<Send />} title="Antrian belum dibuat" description="Antrian bisa dibuat setelah pesanan Siap disebar dan teks undangan disetujui." />
        </Card>
      ) : null}
      {q ? <TextPanel board={board} appHost={appHost} /> : null}
      {q ? <RulesPanel board={board} /> : null}
      {board.sessionHistory.length ? <SessionHistory board={board} /> : null}
    </div>
  );
}

/** Sisa kuota harian nomor klien (gabungan kiriman tim & klien sendiri), selalu terlihat. */
function QuotaCard({ board }: { board: QueueBoard }) {
  const k = board.pacing.quota!;
  const tz = TZ_SHORT[board.event.timezone];
  const tone = k.unlocked ? "warning" : k.remaining === 0 ? "danger" : board.pacing.dailyWarning ? "warning" : "ok";
  return (
    <section aria-label="Kuota harian" className="flex flex-col gap-2 rounded-card border border-border bg-surface px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-body-sm text-fg">
          <span className="font-semibold">Sisa kuota hari ini: </span>
          {k.unlocked ? (
            <span className="font-semibold text-warning-fg">batas dibuka admin</span>
          ) : (
            <span className={cn("font-semibold tabular-nums", tone === "danger" && "text-danger-fg", tone === "warning" && "text-warning-fg")}>
              {k.remaining} dari {k.limit} pesan
            </span>
          )}
        </p>
        <p className="text-caption text-fg-muted">
          {k.used} terkirim hari ini dari nomor klien (tim + klien sendiri) · reset 00.00 {tz}
        </p>
      </div>
      <div role="progressbar" aria-label="Pemakaian kuota harian" aria-valuemin={0} aria-valuemax={k.limit} aria-valuenow={Math.min(k.used, k.limit)} className="h-2 overflow-hidden rounded-full bg-gray-100">
        <div className={cn("h-full rounded-full", tone === "danger" ? "bg-danger" : tone === "warning" ? "bg-warning" : "bg-success")} style={{ width: `${k.percent}%` }} />
      </div>
      {k.shortfall > 0 ? (
        <p className="text-caption text-fg-muted">
          {k.shortfall} tamu Belum tidak muat di sisa kuota hari ini dan dilanjutkan besok{board.estimateDays > 1 ? ` (perkiraan ${board.estimateDays} hari kirim)` : ""}.
        </p>
      ) : null}
    </section>
  );
}

function ModeButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn("focus-ring flex min-h-11 items-center gap-1.5 rounded-button px-3 text-body-sm font-medium [&_svg]:size-4", active ? "bg-navy-900 text-white" : "text-fg-muted hover:text-navy-900")}
    >
      {icon}
      {label}
    </button>
  );
}

function Tile({ label, value, tone, hint }: { label: string; value: number; tone?: "success" | "danger" | "warning"; hint?: string }) {
  return (
    <div className="flex flex-col rounded-card border border-border bg-surface px-3 py-2">
      <dt className="text-caption text-fg-muted">
        {label}
        {hint ? <span className="sr-only"> ({hint})</span> : null}
      </dt>
      <dd className={cn("text-h4 font-semibold tabular-nums", tone === "success" ? "text-success-fg" : tone === "danger" ? "text-danger-fg" : tone === "warning" ? "text-warning-fg" : "text-fg")}>{value}</dd>
    </div>
  );
}

/** Kartu kirim berikutnya: Kirim → WhatsApp terbuka → operator tekan kirim → Terkirim/Gagal. */
function CurrentSend({ board, now, tabId, mode }: { board: QueueBoard; now: number; tabId: string; mode: SendMode }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [busy, setBusy] = useState<"claim" | "confirm" | null>(null);
  const [failOpen, setFailOpen] = useState(false);
  const [fallbackLink, setFallbackLink] = useState<string | null>(null);
  const me = `${board.session?.operator}#${tabId}`;

  const candidates = board.rows.filter((r) => r.status === "pending" && r.assignedTo === "team" && (!r.lockedBy || r.lockedBy === me));
  const row = board.rows.find((r) => r.id === (activeId ?? pickedId)) ?? candidates[0] ?? null;
  // Baris yang dikunci tab ini (mis. setelah muat ulang) tetap bisa dikonfirmasi.
  const active = row && (row.id === activeId || row.lockedBy === me) && row.status === "pending";
  const block = board.pacing.block;
  const until = block && (block.kind === "delay" || block.kind === "break") ? Date.parse(block.until) - now : 0;
  const blocked = Boolean(block && (block.kind === "paused" || block.kind === "daily_limit" || until > 0));

  async function kirim() {
    if (!row || busy || blocked) return;
    setBusy("claim");
    setFallbackLink(null);
    const res = await openChatAfterClaim(() => claimAction({ eventId: board.event.id, recipientId: row.id, tabId, mode }));
    setBusy(null);
    if (!res.ok) return notify.error(res.message);
    setActiveId(row.id);
    if (!res.opened) setFallbackLink(res.link);
  }
  async function confirm(outcome: "sent" | "failed", reason: FailReason | null, note: string) {
    if (!row || !active) return;
    setBusy("confirm");
    const res = await confirmAction({ eventId: board.event.id, recipientId: row.id, tabId, outcome, reason, note });
    setBusy(null);
    if (!res.ok) return notify.error(res.message);
    notify.success(res.message);
    setActiveId(null);
    setPickedId(null);
    setFailOpen(false);
    setFallbackLink(null);
  }

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (!shortcutAllowed(e)) return;
    const k = e.key.toLowerCase();
    if (k === "k" && !active) {
      e.preventDefault();
      void kirim();
    } else if (k === "t" && active && !failOpen) {
      e.preventDefault();
      void confirm("sent", null, "");
    } else if (k === "g" && active) {
      e.preventDefault();
      setFailOpen(true);
    }
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  useEffect(() => {
    const onPick = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (activeId) return notify.error("Selesaikan konfirmasi tamu yang sedang dibuka terlebih dahulu.");
      setPickedId(id);
      document.getElementById("kirim-berikutnya")?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    window.addEventListener("dgv-pick-row", onPick);
    return () => window.removeEventListener("dgv-pick-row", onPick);
  }, [activeId]);

  return (
    <Card id="kirim-berikutnya" className="scroll-mt-20 border-gold-500/60">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          {active ? "Konfirmasi hasil kirim" : "Kirim berikutnya"}
          {row?.kind === "reminder" ? <Badge tone="gold">Pengingat</Badge> : null}
          {row && row.attempt > 1 ? <Badge>Percobaan ke-{row.attempt}</Badge> : null}
        </CardTitle>
        <CardDescription>
          {active
            ? "Tekan kirim di jendela WhatsApp, lalu kembali ke sini dan konfirmasi hasilnya."
            : block?.kind === "delay" && until > 0
              ? `Jeda antar pesan: ${formatCountdown(until)}`
              : block?.kind === "break" && until > 0
                ? `Istirahat antar batch: ${formatCountdown(until)}`
                : "Pesan sudah dipersonalisasi. Periksa nama sebelum menekan kirim di WhatsApp."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {!row ? (
          <p className="text-body-sm text-fg-muted">Tidak ada tamu berstatus Belum untuk tim.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-body font-semibold text-fg">{row.name}</p>
                <p className="text-body-sm text-fg-muted">
                  {row.phoneLabel}
                  {row.category ? ` · ${row.category.name}` : ""}
                  {row.merged ? " · pesan gabungan" : ""}
                </p>
              </div>
              <div className="flex gap-2">
                {row.phone ? <CopyButton value={row.phone} label="Salin nomor" copiedMessage="Nomor disalin." /> : null}
                <CopyButton value={row.text} label="Salin teks" copiedMessage="Teks disalin." />
              </div>
            </div>
            <pre className="max-h-56 overflow-auto whitespace-pre-wrap rounded-input bg-gray-50 p-3 font-sans text-body-sm text-fg-body">{row.text}</pre>
            {fallbackLink ? (
              <Banner tone="warning" title="Jendela WhatsApp diblokir browser">
                Izinkan pop-up untuk situs ini, atau{" "}
                <a className="font-semibold underline" href={fallbackLink} target="digivit-wa" rel="noopener">
                  buka chat di sini
                </a>
                .
              </Banner>
            ) : null}
            {active ? (
              <ConfirmControls disabled={false} busy={busy === "confirm"} failOpen={failOpen} setFailOpen={setFailOpen} onConfirm={confirm} shortcuts />
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={kirim} loading={busy === "claim"} disabled={blocked}>
                  <Send aria-hidden /> Kirim
                  <kbd className="ml-1 rounded bg-white/15 px-1.5 text-caption">K</kbd>
                </Button>
                {pickedId ? (
                  <Button variant="tertiary" onClick={() => setPickedId(null)}>
                    Kembali ke urutan
                  </Button>
                ) : null}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "pending", label: "Belum" },
  { key: "sent", label: "Terkirim" },
  { key: "failed", label: "Gagal" },
  { key: "needs_fix", label: "Perlu perbaikan" },
  { key: "client", label: "Bagian klien" },
];

function QueueTable({ board }: { board: QueueBoard }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [limit, setLimit] = useState(PAGE);
  const counts: Record<Filter, number> = {
    all: board.rows.length,
    pending: board.summary.pending,
    sent: board.summary.sent,
    failed: board.summary.failed,
    needs_fix: board.summary.needsFix,
    client: board.summary.client,
  };
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return board.rows.filter(
      (r) =>
        (filter === "all" || (filter === "client" ? r.assignedTo === "client" : r.status === filter)) &&
        (!cat || r.category?.id === cat) &&
        (!q || r.name.toLowerCase().includes(q) || (r.phone ?? "").includes(q.replace(/\D/g, "") || "§")),
    );
  }, [board.rows, filter, query, cat]);
  const visible = rows.slice(0, limit);
  const sel = new Set(selected);
  const selRows = board.rows.filter((r) => sel.has(r.id));
  const allVisibleSelected = visible.length > 0 && visible.every((r) => sel.has(r.id));
  const tz = board.event.timezone;
  const eventId = board.event.id;

  async function bulk(fn: () => Promise<{ ok: boolean; message: string }>) {
    const res = await fn();
    if (res.ok) {
      notify.success(res.message);
      setSelected([]);
    } else notify.error(res.message);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-end justify-between gap-3">
        <div>
          <CardTitle>Daftar antrian</CardTitle>
          <CardDescription>Urutan: kategori prioritas, lalu nama. Nomor yang dipakai beberapa tamu ditandai &quot;Nomor sama&quot;.</CardDescription>
        </div>
        {board.queue?.clientSelfSend || board.summary.client ? <Badge tone="gold">Kirim sendiri aktif · {board.summary.client} tamu bagian klien</Badge> : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div role="tablist" aria-label="Saring status" className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => {
                setFilter(f.key);
                setLimit(PAGE);
              }}
              className={cn(
                "focus-ring min-h-11 rounded-pill border px-3 text-body-sm font-medium",
                filter === f.key ? "border-navy-900 bg-navy-900 text-white" : "border-border bg-surface text-fg-muted hover:text-navy-900",
              )}
            >
              {f.label} <span className="tabular-nums">({counts[f.key]})</span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input aria-label="Cari nama atau nomor" placeholder="Cari nama atau nomor" leading={<Search aria-hidden />} value={query} onChange={(e) => setQuery(e.target.value)} className="flex-1" />
          {board.categories.length ? (
            <Select aria-label="Saring kategori" value={cat} onChange={(e) => setCat(e.target.value)} className="sm:w-48">
              <option value="">Semua kategori</option>
              {board.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          ) : null}
        </div>

        {selected.length ? (
          <div className="flex flex-wrap items-center gap-2 rounded-card border border-gold-500/50 bg-gold-200/30 p-2" aria-live="polite">
            <span className="px-1 text-body-sm font-semibold text-fg">{selected.length} dipilih</span>
            <Button size="sm" variant="secondary" onClick={() => bulk(() => resendAction({ eventId, recipientIds: selected, kind: "invitation" }))}>
              Kirim ulang undangan
            </Button>
            <Button size="sm" variant="secondary" onClick={() => bulk(() => resendAction({ eventId, recipientIds: selected, kind: "reminder" }))}>
              Kirim pengingat
            </Button>
            <Button size="sm" variant="secondary" onClick={() => bulk(() => requestCorrectionAction({ eventId, recipientIds: selected }))}>
              Minta klien koreksi nomor
            </Button>
            {selRows.length > 1 ? (
              <Button size="sm" variant="secondary" onClick={() => bulk(() => mergeAction({ eventId, recipientIds: selected }))}>
                Gabung jadi satu pesan
              </Button>
            ) : null}
            <Button size="sm" variant="secondary" onClick={() => bulk(() => assignAction({ eventId, recipientIds: selected, to: "client" }))}>
              Pindah ke klien
            </Button>
            <Button size="sm" variant="secondary" onClick={() => bulk(() => assignAction({ eventId, recipientIds: selected, to: "team" }))}>
              Pindah ke tim
            </Button>
            <Button size="sm" variant="tertiary" onClick={() => setSelected([])}>
              Batal pilih
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <ActionDialog
              trigger={
                <Button size="sm" variant="tertiary">
                  <Users aria-hidden /> Klien kirim sendiri
                </Button>
              }
              title="Pindahkan ke klien (kirim sendiri)"
              description="Semua tamu yang belum terkirim dipindahkan ke daftar klien. Klien mengirim dari HP lewat portal dengan aturan jeda yang sama. Tamu yang sudah terkirim atau sedang diproses tidak dipindah."
              confirmLabel="Pindahkan"
              onSubmit={() => assignAction({ eventId, recipientIds: "all_unsent", to: "client" })}
            />
            {board.summary.client ? (
              <ActionDialog
                trigger={
                  <Button size="sm" variant="tertiary">
                    Ambil alih semua bagian klien
                  </Button>
                }
                title="Ambil alih oleh tim"
                description="Semua tamu bagian klien yang belum terkirim dikembalikan ke antrian tim."
                confirmLabel="Ambil alih"
                onSubmit={() => assignAction({ eventId, recipientIds: board.rows.filter((r) => r.assignedTo === "client").map((r) => r.id), to: "team" })}
              />
            ) : null}
          </div>
        )}

        {rows.length === 0 ? (
          <EmptyState icon={<Search />} title="Tidak ada tamu" description="Ubah saringan atau kata pencarian." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-body-sm">
              <thead className="border-b border-border text-caption text-fg-muted">
                <tr>
                  <th className="w-11 py-2">
                    <input
                      type="checkbox"
                      aria-label="Pilih semua yang tampil"
                      className="focus-ring size-5 accent-navy-900"
                      checked={allVisibleSelected}
                      onChange={(e) => setSelected(e.target.checked ? [...new Set([...selected, ...visible.map((r) => r.id)])] : selected.filter((x) => !visible.some((v) => v.id === x)))}
                    />
                  </th>
                  <th className="py-2 pr-3 font-medium">Tamu</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Dikirim</th>
                  <th className="py-2 pr-3 font-medium">Membuka</th>
                  <th className="py-2 font-medium">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map((r) => (
                  <QueueRow key={r.id} r={r} eventId={eventId} tz={tz} checked={sel.has(r.id)} onCheck={(v) => setSelected(v ? [...selected, r.id] : selected.filter((x) => x !== r.id))} />
                ))}
              </tbody>
            </table>
            {rows.length > limit ? (
              <div className="pt-3">
                <Button variant="tertiary" onClick={() => setLimit(limit + PAGE)}>
                  Tampilkan {Math.min(PAGE, rows.length - limit)} lagi (dari {rows.length})
                </Button>
              </div>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function QueueRow({ r, eventId, tz, checked, onCheck }: { r: QueueRowView; eventId: string; tz: QueueBoard["event"]["timezone"]; checked: boolean; onCheck: (v: boolean) => void }) {
  const [dialog, setDialog] = useState<null | "phone" | "salutation">(null);
  const [phone, setPhone] = useState(r.phone ?? "");
  const [sal, setSal] = useState(r.salutation ?? "");
  return (
    <tr className={cn("align-top", r.lockedBy && "bg-info-bg/40")}>
      <td className="py-2">
        <input type="checkbox" aria-label={`Pilih ${r.name}`} className="focus-ring size-5 accent-navy-900" checked={checked} onChange={(e) => onCheck(e.target.checked)} />
      </td>
      <td className="py-2 pr-3">
        <p className="font-semibold text-fg">{r.name}</p>
        <p className="text-caption text-fg-muted">
          {r.phoneLabel}
          {r.category ? ` · ${r.category.name}` : ""}
        </p>
        <div className="mt-1 flex flex-wrap gap-1">
          {r.duplicate ? <Badge tone="warning">Nomor sama</Badge> : null}
          {r.merged ? <Badge tone="navy">Gabungan {r.names.length}</Badge> : null}
          {r.assignedTo === "client" ? <Badge tone="gold">Bagian klien</Badge> : null}
          {r.correctionRequested ? <Badge tone="info">Koreksi diminta</Badge> : null}
          {r.lockedBy ? <Badge tone="info">Diproses {r.lockedBy.split("#")[0]}</Badge> : null}
        </div>
      </td>
      <td className="py-2 pr-3">
        <DeliveryStatusBadge status={r.status} />
        {r.failReason ? <p className="mt-1 text-caption text-danger-fg">{FAIL_REASONS[r.failReason]}{r.note ? `: ${r.note}` : ""}</p> : null}
        {r.attempt > 1 || r.kind === "reminder" ? (
          <p className="mt-1 text-caption text-fg-muted">
            {r.kind === "reminder" ? "Pengingat" : "Undangan"} · percobaan {r.attempt}
          </p>
        ) : null}
      </td>
      <td className="py-2 pr-3 text-caption text-fg-muted">
        {r.sentAt ? (
          <>
            {formatDate(new Date(r.sentAt), tz)}, {formatTime(new Date(r.sentAt), tz)}
            <br />
            {r.sender === "client" ? "Klien" : r.sentBy}
            {r.batchNo ? ` · batch ${r.batchNo}` : ""}
          </>
        ) : (
          "—"
        )}
      </td>
      <td className="py-2 pr-3 text-caption">{r.status === "sent" ? r.opened.opened ? <span className="text-success-fg">Ya ({r.opened.via === "rsvp" ? "RSVP" : r.opened.via === "checkin" ? "check-in" : "link"})</span> : <span className="text-fg-muted">Belum</span> : "—"}</td>
      <td className="py-2 text-right">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="tertiary" size="icon" aria-label={`Aksi untuk ${r.name}`}>
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {r.status === "pending" && r.assignedTo === "team" ? (
              <DropdownMenuItem onSelect={() => window.dispatchEvent(new CustomEvent("dgv-pick-row", { detail: r.id }))}>Kirim tamu ini</DropdownMenuItem>
            ) : null}
            {r.status !== "sent" ? <DropdownMenuItem onSelect={() => setDialog("phone")}>Koreksi nomor</DropdownMenuItem> : null}
            {!r.merged && r.status === "pending" ? <DropdownMenuItem onSelect={() => setDialog("salutation")}>Ubah sapaan</DropdownMenuItem> : null}
            {r.merged && r.status === "pending" ? (
              <DropdownMenuItem
                onSelect={async () => {
                  const res = await splitAction({ eventId, recipientId: r.id });
                  if (res.ok) notify.success(res.message);
                  else notify.error(res.message);
                }}
              >
                Pisah pesan gabungan
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={async () => {
                try {
                  await navigator.clipboard.writeText(r.text);
                  notify.success("Teks disalin.");
                } catch {
                  notify.error("Tidak bisa menyalin otomatis.");
                }
              }}
            >
              Salin teks pesan
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <ActionDialog
          open={dialog === "phone"}
          onOpenChange={(o) => setDialog(o ? "phone" : null)}
          title={`Koreksi nomor ${r.name}`}
          description="Tamu kembali ke status Belum setelah nomor diperbaiki. Perubahan tercatat di log aktivitas."
          confirmLabel="Simpan nomor"
          onSubmit={() => correctPhoneAction({ eventId, recipientId: r.id, phone })}
        >
          <Field label="Nomor WhatsApp" required helper="Contoh: 0812-3456-7890">
            <Input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
        </ActionDialog>
        <ActionDialog
          open={dialog === "salutation"}
          onOpenChange={(o) => setDialog(o ? "salutation" : null)}
          title={`Sapaan untuk ${r.name}`}
          description={`Bawaan kategori: ${r.defaultSalutation || "tanpa sapaan"}.`}
          confirmLabel="Simpan"
          onSubmit={() => setSalutationAction({ eventId, recipientId: r.id, salutation: sal })}
        >
          <Field label="Sapaan">
            <Select value={sal} onChange={(e) => setSal(e.target.value)}>
              <option value="">Ikuti kategori</option>
              {SALUTATIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </Field>
        </ActionDialog>
      </td>
    </tr>
  );
}

function SessionHistory({ board }: { board: QueueBoard }) {
  const tz = board.event.timezone;
  const at = (iso: string | null) => (iso ? `${formatDate(new Date(iso), tz)}, ${formatTime(new Date(iso), tz)}` : "—");
  return (
    <Card>
      <CardHeader>
        <CardTitle>Riwayat sesi</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y divide-border text-body-sm">
          {board.sessionHistory.map((s) => (
            <li key={s.id} className="flex flex-col gap-0.5 py-2">
              <span className="font-semibold text-fg">
                {s.deviceLabel} · {s.operator}
              </span>
              <span className="text-caption text-fg-muted">
                {at(s.startedAt)} → {at(s.endedAt)} · {s.sentCount} terkirim, {s.failedCount} gagal · logout {s.checklist ? "dikonfirmasi" : "—"}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
