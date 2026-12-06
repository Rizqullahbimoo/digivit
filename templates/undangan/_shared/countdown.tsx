"use client";

import { useEffect, useState } from "react";
import { countdownParts } from "@/lib/domain/invitation";
import { cn } from "@/lib/utils";

/** Hitung mundur ke sesi pertama. Mulai dari waktu server agar tidak beda saat hidrasi. */
export function Countdown({ target, nowIso, className, cellClassName, numberClassName, labelClassName }: { target: string; nowIso: string; className?: string; cellClassName?: string; numberClassName?: string; labelClassName?: string }) {
  const [now, setNow] = useState(() => Date.parse(nowIso));
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const c = countdownParts(target, now);
  if (c.done) return <p className={cn("text-center", className)}>Acara sedang berlangsung atau telah selesai.</p>;
  const cells: [number, string][] = [
    [c.days, "Hari"],
    [c.hours, "Jam"],
    [c.minutes, "Menit"],
    [c.seconds, "Detik"],
  ];
  return (
    <div className={cn("grid grid-cols-4 gap-2", className)} role="timer" aria-label={`${c.days} hari ${c.hours} jam ${c.minutes} menit lagi`}>
      {cells.map(([n, l]) => (
        <div key={l} className={cn("flex flex-col items-center", cellClassName)} aria-hidden>
          <span className={cn("tabular-nums", numberClassName)}>{String(n).padStart(2, "0")}</span>
          <span className={labelClassName}>{l}</span>
        </div>
      ))}
    </div>
  );
}
