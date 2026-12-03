"use client";

import { AlertTriangle, CheckCircle2, CloudOff, Minus, Plus, Search, UserPlus, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatTime, type EventTimezone } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ScanView } from "@/lib/usher/use-usher";

/**
 * Layar penuh hasil scan (desain 10.3–10.5, PRD F-CHK-04): hijau/kuning/merah,
 * kembali otomatis ke kamera. Hitung mundur berhenti saat usher menyentuh layar.
 */
const AUTO_CLOSE_MS = { valid: 3500, duplicate: 8000, unknown: 8000 } as const;

export function ScanResult({
  result,
  timezone,
  onClose,
  onCompanions,
  onSearch,
  onWalkin,
  walkinLabel = "BERHASIL CHECK-IN",
}: {
  result: ScanView & { kind?: "scan" | "walkin" };
  timezone: EventTimezone;
  onClose: () => void;
  onCompanions: (ref: string, count: number) => void;
  onSearch: () => void;
  onWalkin: () => void;
  walkinLabel?: string;
}) {
  const [held, setHeld] = useState(false);
  const [count, setCount] = useState(result.companions);
  const [left, setLeft] = useState<number>(AUTO_CLOSE_MS[result.outcome]);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const time = (iso: string) => formatTime(new Date(iso), timezone);
  const max = result.guest?.maxCompanions ?? 0;

  const finish = () => {
    if (result.outcome === "valid" && count !== result.companions) onCompanions(result.ref, count);
    onClose();
  };
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });

  useEffect(() => {
    closeBtn.current?.focus();
  }, []);

  useEffect(() => {
    if (held) return;
    const t = setInterval(() => {
      setLeft((ms) => {
        if (ms <= 250) {
          clearInterval(t);
          setTimeout(() => finishRef.current(), 0);
          return 0;
        }
        return ms - 250;
      });
    }, 250);
    return () => clearInterval(t);
  }, [held]);

  const tone = {
    valid: { box: "bg-success text-white", icon: <CheckCircle2 aria-hidden className="size-24" />, title: result.kind === "walkin" ? walkinLabel : "BERHASIL CHECK-IN" },
    duplicate: { box: "bg-scan-warning text-gray-900", icon: <AlertTriangle aria-hidden className="size-24" />, title: "QR SUDAH DIGUNAKAN" },
    unknown: { box: "bg-danger text-white", icon: <XCircle aria-hidden className="size-24" />, title: "QR TIDAK DIKENALI" },
  }[result.outcome];

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="scan-result-title"
      className={cn("fixed inset-0 z-50 flex flex-col overflow-y-auto px-5 pt-[max(env(safe-area-inset-top),1.5rem)] pb-[max(env(safe-area-inset-bottom),1.25rem)] animate-fade-in", tone.box)}
      onPointerDown={() => setHeld(true)}
      onKeyDown={(e) => {
        if (e.key === "Escape") finish();
        else setHeld(true);
      }}
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 text-center">
        {tone.icon}
        <h2 id="scan-result-title" className="text-h3 font-bold tracking-wide text-inherit">
          {tone.title}
        </h2>

        {result.guest ? (
          <div className="flex flex-col items-center gap-1">
            <p className="text-[2rem] leading-tight font-bold break-words">{result.guest.name}</p>
            {result.guest.institution ? <p className="text-body-lg">{result.guest.institution}</p> : null}
            {result.guest.category ? <p className="mt-1 rounded-pill border-2 border-current px-4 py-1 text-body font-semibold">{result.guest.category.name}</p> : null}
          </div>
        ) : null}

        {result.outcome === "valid" && result.at ? <p className="text-body-lg">Pukul {time(result.at)}</p> : null}

        {result.outcome === "duplicate" ? (
          <div className="flex flex-col gap-1">
            <p className="text-body-lg font-semibold">{result.first ? `Sudah check-in pukul ${time(result.first.at)}` : "Tamu ini sudah check-in."}</p>
            {result.first ? <p className="text-body">oleh {result.first.by}</p> : null}
            <p className="mt-2 text-body">Tidak dicatat sebagai kehadiran baru. Bila keliru, hubungi admin.</p>
          </div>
        ) : null}

        {result.outcome === "unknown" ? <p className="text-body-lg">Kode tidak terdaftar untuk acara ini. Cari nama tamu atau catat sebagai walk-in.</p> : null}

        {result.outcome === "valid" && max > 0 ? (
          <div className="mt-2 flex w-full flex-col items-center gap-2 rounded-card-lg bg-white/15 p-4">
            <p id="companions-label" className="text-body font-semibold">
              Pendamping yang hadir (maks. {max})
            </p>
            <div className="flex items-center gap-5" role="group" aria-labelledby="companions-label">
              <button type="button" aria-label="Kurangi pendamping" disabled={count <= 0} onClick={() => setCount((c) => Math.max(0, c - 1))} className="btn-raised focus-ring flex size-14 items-center justify-center rounded-full bg-white text-success-fg disabled:opacity-40">
                <Minus className="size-7" />
              </button>
              <output aria-live="polite" className="w-12 text-[2.5rem] font-bold tabular-nums">
                {count}
              </output>
              <button type="button" aria-label="Tambah pendamping" disabled={count >= max} onClick={() => setCount((c) => Math.min(max, c + 1))} className="btn-raised focus-ring flex size-14 items-center justify-center rounded-full bg-white text-success-fg disabled:opacity-40">
                <Plus className="size-7" />
              </button>
            </div>
          </div>
        ) : null}

        {result.offline && result.outcome !== "unknown" ? (
          <p className="flex items-center gap-2 rounded-pill bg-black/20 px-4 py-2 text-body-sm font-semibold">
            <CloudOff aria-hidden className="size-4" />
            Tercatat offline, menunggu sinkronisasi
          </p>
        ) : null}
        {result.offline && result.outcome === "unknown" ? <p className="text-body-sm">Dicek dengan data offline di perangkat. Tamu yang baru ditambahkan mungkin belum ada.</p> : null}
      </div>

      <div className="mx-auto flex w-full max-w-md flex-col gap-3 pt-4">
        {result.outcome === "unknown" ? (
          <div className="grid grid-cols-2 gap-3">
            <Button size="lg" variant="secondary" onClick={onSearch}>
              <Search />
              Cari Nama
            </Button>
            <Button size="lg" variant="secondary" onClick={onWalkin}>
              <UserPlus />
              Input Walk-in
            </Button>
          </div>
        ) : null}
        <Button ref={closeBtn} size="lg" fullWidth variant={result.outcome === "duplicate" ? "primary" : "secondary"} onClick={finish}>
          Scan Berikutnya{!held && left > 0 ? ` (${Math.ceil(left / 1000)})` : ""}
        </Button>
      </div>
    </div>
  );
}
