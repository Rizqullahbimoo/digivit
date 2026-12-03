"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

/**
 * Polling ≤10 detik (PRD US-A06) sampai Supabase Realtime dipasang.
 * Berhenti saat tab tidak terlihat agar tidak membebani server.
 */
export function AutoRefresh({ intervalMs = 10_000 }: { intervalMs?: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [last, setLast] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      startTransition(() => router.refresh());
      setLast(new Date());
    };
    const t = setInterval(tick, intervalMs);
    return () => clearInterval(t);
  }, [router, intervalMs]);

  return (
    <p className="flex items-center gap-1.5 text-caption text-fg-muted" aria-live="off">
      <RefreshCw aria-hidden className={`size-3.5 ${pending ? "animate-spin motion-reduce:animate-none" : ""}`} />
      Diperbarui otomatis tiap {Math.round(intervalMs / 1000)} detik
      {last ? ` · terakhir ${last.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : ""}
    </p>
  );
}
