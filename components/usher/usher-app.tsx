"use client";

import { CheckCircle2, CircleAlert, Cloud, CloudOff, Download, ListChecks, LogOut, QrCode, RefreshCw, Search, Settings2, Trash2, UserPlus, Volume2, VolumeX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { notify } from "@/components/ui/toast";
import { usherLogout } from "@/lib/actions/usher";
import { parseScannedCode } from "@/lib/domain/checkin";
import { CATEGORY_TONE } from "@/lib/domain/labels";
import { formatDate, formatTime, type EventTimezone } from "@/lib/format";
import { scanFeedback } from "@/lib/usher/feedback";
import type { ManifestGuest } from "@/lib/usher/protocol";
import { useUsher, type ScanView } from "@/lib/usher/use-usher";
import { cn } from "@/lib/utils";
import { GuestSearch } from "./guest-search";
import { QrScanner } from "./qr-scanner";
import { ScanResult } from "./scan-result";
import { WalkinForm } from "./walkin-form";

type Tab = "scan" | "cari" | "walkin" | "hadir" | "lainnya";

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "scan", label: "Scan", icon: <QrCode /> },
  { id: "cari", label: "Cari", icon: <Search /> },
  { id: "walkin", label: "Walk-in", icon: <UserPlus /> },
  { id: "hadir", label: "Hadir", icon: <ListChecks /> },
  { id: "lainnya", label: "Lainnya", icon: <Settings2 /> },
];

const SYNC_LABEL = {
  online: { label: "Online", tone: "bg-success text-white", icon: <Cloud /> },
  done: { label: "Sinkron selesai", tone: "bg-success text-white", icon: <CheckCircle2 /> },
  syncing: { label: "Menyinkronkan…", tone: "bg-info text-white", icon: <RefreshCw className="animate-spin" /> },
  pending: { label: "Menunggu sinkronisasi", tone: "bg-scan-warning text-gray-900", icon: <RefreshCw /> },
  offline: { label: "Offline", tone: "bg-gray-600 text-white", icon: <CloudOff /> },
  failed: { label: "Sinkronisasi gagal", tone: "bg-danger text-white", icon: <CircleAlert /> },
} as const;

/** Aplikasi usher hari-H (PRD 7.2, 10.3; desain 10). Mode gelap, satu tangan, tombol besar. */
export function UsherApp({ token, initialEventName }: { token: string; initialEventName: string }) {
  const router = useRouter();
  const u = useUsher(token);
  const [tab, setTab] = useState<Tab>("scan");
  const [result, setResult] = useState<(ScanView & { kind?: "scan" | "walkin" }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [sound, setSound] = useState(true);
  const [preparing, setPreparing] = useState(false);
  const tz: EventTimezone = u.manifest?.event.timezone ?? "Asia/Jakarta";
  const time = (iso: string) => formatTime(new Date(iso), tz);

  useEffect(() => {
    const saved = localStorage.getItem("dgv_usher_sound");
    if (saved === "0") queueMicrotask(() => setSound(false));
    // Service worker hanya di build produksi agar mode pengembangan tidak memakai aset usang.
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/usher-sw.js", { scope: "/u/" }).catch(() => undefined);
    }
  }, []);

  const runScan = useCallback(
    async (code: string, method: "qr" | "manual_search") => {
      if (busy) return;
      setBusy(true);
      try {
        const r = await u.scan(code, method);
        scanFeedback(r.outcome, sound);
        setResult({ ...r, kind: "scan" });
      } catch {
        // Galat sesi ditangani lewat u.auth.
      } finally {
        setBusy(false);
      }
    },
    [busy, u, sound],
  );

  const onCode = useCallback(
    (text: string) => {
      const code = parseScannedCode(text);
      if (!code) {
        scanFeedback("unknown", sound);
        setResult({ ref: "", outcome: "unknown", guest: null, at: null, first: null, offline: !u.online, companions: 0, kind: "scan" });
        return;
      }
      void runScan(code, "qr");
    },
    [runScan, sound, u.online],
  );

  const searchPhone = useCallback(
    async (digits: string) => {
      try {
        const res = await fetch(`/u/${token}/api/cari?telp=${encodeURIComponent(digits)}`, { cache: "no-store" });
        if (!res.ok) return null;
        return ((await res.json()) as { codes: string[] }).codes;
      } catch {
        return null;
      }
    },
    [token],
  );

  const ev = u.manifest?.event;
  const sync = SYNC_LABEL[u.syncState];

  return (
    <div className="flex min-h-dvh flex-col bg-gray-900 text-white">
      <header className="sticky top-0 z-30 border-b border-gray-800 bg-gray-900/95 px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-3 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-caption text-gray-300">{u.manifest?.usher.label ?? "Usher"}</p>
            <h1 className="truncate text-body-lg font-semibold text-white">{ev?.name ?? initialEventName}</h1>
          </div>
          <button
            type="button"
            onClick={() => setTab("lainnya")}
            className={cn("btn-raised focus-ring flex min-h-11 shrink-0 items-center gap-1.5 rounded-pill px-3 text-body-sm font-semibold [&_svg]:size-4", sync.tone)}
          >
            {sync.icon}
            <span>{sync.label}</span>
            {u.pendingCount > 0 ? <span className="tabular-nums">({u.pendingCount})</span> : null}
          </button>
        </div>
        <div className="mx-auto mt-2 flex max-w-xl gap-4 text-body-sm text-gray-300" aria-live="polite">
          <span>
            Hadir <strong className="text-body-lg text-white tabular-nums">{u.stats.arrived}</strong>/{u.stats.invited}
          </span>
          <span>
            Walk-in <strong className="text-body-lg text-white tabular-nums">{u.stats.walkin}</strong>
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-4 pb-28">
        {!u.loaded ? <p className="py-10 text-center text-body text-gray-300">Menyiapkan data…</p> : null}

        {u.loaded && !u.manifest ? (
          <div role="alert" className="mb-4 rounded-card-lg bg-gray-800 p-4 text-body">
            {u.online ? "Mengunduh daftar tamu…" : "Daftar tamu belum tersimpan di perangkat ini. Sambungkan internet agar scan bisa divalidasi."}
          </div>
        ) : null}

        {tab === "scan" ? (
          <section aria-label="Scan QR" className="flex flex-col gap-4">
            <QrScanner paused={Boolean(result) || busy || tab !== "scan"} onCode={onCode} />
            <p className="text-center text-body-lg">Arahkan kamera ke QR tamu</p>
            <div className="grid grid-cols-2 gap-3">
              <Button size="lg" variant="secondary" onClick={() => setTab("cari")}>
                <Search />
                Cari Tamu
              </Button>
              <Button size="lg" variant="accent" onClick={() => setTab("walkin")}>
                <UserPlus />
                Walk-in
              </Button>
            </div>
            {!u.online ? (
              <p className="rounded-card-lg bg-gray-800 p-4 text-body text-gray-200">
                Offline: scan dicek dengan data di perangkat{u.manifest ? ` (per ${time(u.manifest.generatedAt)})` : ""} dan disimpan untuk disinkronkan. Saat offline, satu pintu sebaiknya
                memakai satu perangkat agar tidak ada scan ganda antarperangkat.
              </p>
            ) : null}
          </section>
        ) : null}

        {tab === "cari" ? (
          <section aria-label="Cari tamu">
            <GuestSearch
              guests={u.manifest?.guests ?? []}
              pendingCodes={new Set(u.pendingByCode.keys())}
              timezone={tz}
              online={u.online}
              searchPhone={searchPhone}
              onCheckin={(g: ManifestGuest) => void runScan(g.code, "manual_search")}
            />
          </section>
        ) : null}

        {tab === "walkin" ? (
          <section aria-labelledby="walkin-title" className="rounded-card-lg bg-surface p-5 text-fg">
            <h2 id="walkin-title" className="text-h4">
              Tamu Walk-in
            </h2>
            <p className="mt-1 mb-5 text-body-sm text-fg-muted">Untuk tamu tanpa undangan. Jam kedatangan dicatat otomatis.</p>
            <WalkinForm
              mode="usher"
              photoRequired={ev?.settings.walkinPhotoRequired ?? false}
              onSubmit={async (data) => {
                const r = await u.walkin(data);
                if (!r.ok) return r;
                scanFeedback("valid", sound);
                setResult({ ref: r.ref, outcome: "valid", guest: { id: r.ref, code: "", name: r.name, institution: data.institution || null, category: null, maxCompanions: 0, rsvpCompanions: null }, at: r.at, first: null, offline: r.offline, companions: 0, kind: "walkin" });
                return { ok: true };
              }}
            />
          </section>
        ) : null}

        {tab === "hadir" ? (
          <section aria-labelledby="hadir-title" className="flex flex-col gap-3">
            <h2 id="hadir-title" className="text-h4 text-white">
              Daftar Hadir
            </h2>
            {u.attendance.length === 0 ? <p className="rounded-card-lg bg-gray-800 p-4 text-body text-gray-200">Belum ada tamu yang hadir.</p> : null}
            <ol className="flex flex-col gap-2">
              {u.attendance.slice(0, 200).map((r) => (
                <li key={r.key} className="flex items-center gap-3 rounded-card-lg bg-surface px-4 py-3 text-fg">
                  <time dateTime={r.at} className="w-20 shrink-0 text-body-sm font-semibold tabular-nums text-navy-900">
                    {formatTime(new Date(r.at), tz)}
                  </time>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-body font-semibold">{r.name}</span>
                    <span className="flex flex-wrap items-center gap-1.5 text-caption text-fg-muted">
                      {r.institution ? <span className="truncate">{r.institution}</span> : null}
                      {r.source === "walkin" ? <Badge tone="info">Walk-in</Badge> : r.category ? <Badge tone={CATEGORY_TONE[r.category.color]}>{r.category.name}</Badge> : null}
                      {r.pending ? <Badge tone="warning">Belum sinkron</Badge> : r.offline ? <Badge tone="neutral">Offline</Badge> : null}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {tab === "lainnya" ? (
          <section aria-labelledby="lainnya-title" className="flex flex-col gap-4">
            <h2 id="lainnya-title" className="text-h4 text-white">
              Sinkronisasi & Pengaturan
            </h2>

            <div className="flex flex-col gap-3 rounded-card-lg bg-surface p-5 text-fg">
              <h3 className="text-body-lg font-semibold">Status sinkronisasi</h3>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body-sm">
                <dt className="text-fg-muted">Koneksi</dt>
                <dd className="font-semibold">{u.online ? "Online" : "Offline"}</dd>
                <dt className="text-fg-muted">Belum terkirim</dt>
                <dd className="font-semibold tabular-nums">{u.pendingCount} data</dd>
                <dt className="text-fg-muted">Sinkron terakhir</dt>
                <dd className="font-semibold">{u.meta.lastSyncAt ? `${formatDate(new Date(u.meta.lastSyncAt), tz)}, ${time(u.meta.lastSyncAt)}` : "Belum pernah"}</dd>
                <dt className="text-fg-muted">Data tamu</dt>
                <dd className="font-semibold">{u.manifest ? `${u.manifest.guests.length} tamu, per ${time(u.manifest.generatedAt)}` : "Belum diunduh"}</dd>
              </dl>
              {u.syncError ? (
                <p role="alert" className="rounded-card bg-danger-bg p-3 text-body-sm text-danger-fg">
                  {u.syncError}
                </p>
              ) : null}
              {u.failedOps.length ? (
                <ul className="flex flex-col gap-2">
                  {u.failedOps.map((op) => (
                    <li key={op.ref} className="flex items-center justify-between gap-3 rounded-card border border-danger/40 p-3 text-body-sm">
                      <span>
                        {op.kind === "walkin" ? `Walk-in "${op.data.name}"` : "Check-in"}: {op.lastError?.replace(/^Ditolak: /, "")}
                      </span>
                      <Button variant="tertiary" size="icon" aria-label="Buang data yang ditolak" onClick={() => void u.discardFailed(op.ref)}>
                        <Trash2 />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <Button variant="secondary" onClick={() => void u.flush()} loading={u.syncing} loadingText="Menyinkronkan…" disabled={!u.pendingCount}>
                <RefreshCw />
                Sinkronkan Sekarang
              </Button>
            </div>

            <div className="flex flex-col gap-3 rounded-card-lg bg-surface p-5 text-fg">
              <h3 className="text-body-lg font-semibold">Mode offline</h3>
              <p className="text-body-sm text-fg-muted">
                Tekan sebelum acara dimulai, saat koneksi masih bagus. Daftar tamu (tanpa nomor HP) disimpan di perangkat agar scan tetap jalan bila sinyal hilang. Saat offline, satu pintu
                sebaiknya satu perangkat.
              </p>
              {u.meta.offlineReadyAt ? <p className="text-body-sm font-semibold text-success-fg">Siap offline sejak {time(u.meta.offlineReadyAt)}.</p> : null}
              <Button
                onClick={async () => {
                  setPreparing(true);
                  const r = await u.prepareOffline();
                  setPreparing(false);
                  if (!r.ok) notify.error(r.message);
                  else if (!r.pageCached) notify.warning(`${r.guests} tamu tersimpan. Halaman belum bisa disimpan untuk dibuka tanpa internet; jangan tutup tab ini.`);
                  else notify.success(`Siap offline: ${r.guests} tamu tersimpan di perangkat.`);
                }}
                loading={preparing}
                loadingText="Menyiapkan…"
              >
                <Download />
                Siapkan Mode Offline
              </Button>
            </div>

            <div className="flex flex-col gap-1 rounded-card-lg bg-surface p-5 text-fg">
              <h3 className="mb-1 text-body-lg font-semibold">Perangkat</h3>
              <button
                type="button"
                aria-pressed={sound}
                onClick={() => {
                  const next = !sound;
                  setSound(next);
                  localStorage.setItem("dgv_usher_sound", next ? "1" : "0");
                }}
                className="btn-raised focus-ring flex min-h-12 items-center justify-between rounded-button border border-gray-200 bg-gray-50 px-3 text-body"
              >
                <span className="flex items-center gap-3">
                  {sound ? <Volume2 aria-hidden className="size-5" /> : <VolumeX aria-hidden className="size-5" />}
                  Suara saat scan
                </span>
                <span className="font-semibold">{sound ? "Aktif" : "Mati"}</span>
              </button>
              <p className="text-caption text-fg-muted">Getar ikut aktif di perangkat yang mendukung.</p>
            </div>

            <Button
              variant="secondary"
              onClick={async () => {
                if (u.pendingCount > 0) {
                  notify.error(`Masih ada ${u.pendingCount} data belum terkirim. Sinkronkan dulu sebelum keluar.`);
                  return;
                }
                await u.clearDevice();
                await usherLogout(token);
                router.replace(`/u/${token}`);
              }}
            >
              <LogOut />
              Keluar & Hapus Data Perangkat
            </Button>
          </section>
        ) : null}
      </main>

      <nav aria-label="Menu usher" className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-800 bg-gray-900 pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto grid max-w-xl grid-cols-5">
          {TABS.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                aria-current={tab === t.id ? "page" : undefined}
                onClick={() => setTab(t.id)}
                className={cn(
                  "focus-ring flex min-h-16 w-full flex-col items-center justify-center gap-1 text-caption font-semibold [&_svg]:size-6",
                  tab === t.id ? "text-gold-500" : "text-gray-300",
                )}
              >
                {t.icon}
                {t.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {result ? (
        <ScanResult
          key={result.ref || "unknown"}
          result={result}
          timezone={tz}
          walkinLabel="WALK-IN TERCATAT"
          onClose={() => setResult(null)}
          onCompanions={(ref, n) => void u.setCompanions(ref, n)}
          onSearch={() => {
            setResult(null);
            setTab("cari");
          }}
          onWalkin={() => {
            setResult(null);
            setTab("walkin");
          }}
        />
      ) : null}

      {u.auth ? (
        <div role="alertdialog" aria-modal="true" aria-labelledby="auth-title" className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-5">
          <div className="flex w-full max-w-md flex-col gap-4 rounded-card-lg bg-surface p-6 text-fg">
            <CircleAlert aria-hidden className="size-10 text-danger" />
            <h2 id="auth-title" className="text-h4">
              {u.auth.kind === "session" ? "Masukkan PIN lagi" : "Akses tidak berlaku"}
            </h2>
            <p className="text-body">{u.auth.message}</p>
            {u.pendingCount > 0 ? <p className="text-body-sm text-fg-muted">{u.pendingCount} data yang belum terkirim tetap tersimpan di perangkat ini dan akan dikirim setelah masuk lagi.</p> : null}
            {u.auth.kind === "session" ? (
              <Button size="lg" onClick={() => router.replace(`/u/${token}`)}>
                Masukkan PIN
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
