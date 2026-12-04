import { Check } from "lucide-react";
import type { ProgressState } from "@/lib/domain/client-portal";
import { cn } from "@/lib/utils";

/**
 * Timeline 8 langkah persiapan (desain 7.2). Status selalu ditulis, warna bukan satu-satunya
 * penanda. `orientation="horizontal"` hanya di ≥ md; mobile selalu vertikal ringkas.
 */
export function ProgressTimeline({ progress, compact = false, className }: { progress: ProgressState; compact?: boolean; className?: string }) {
  const current = progress.steps.find((s) => s.state === "current");
  return (
    <>
      {/* Mobile: ringkas (bar + langkah saat ini), daftar lengkap bisa dibuka */}
      <div className={cn("flex flex-col gap-3 md:hidden", className)}>
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-body-sm font-semibold text-fg">{progress.stopped ? "Pesanan berhenti" : current ? current.label : "Semua langkah selesai"}</p>
          <p className="text-caption tabular-nums text-fg-muted">
            {progress.done} dari {progress.steps.length} selesai
          </p>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-gray-200" aria-hidden>
          <div className={cn("h-full rounded-full", progress.stopped ? "bg-gray-500" : "bg-success")} style={{ width: `${(progress.done / progress.steps.length) * 100}%` }} />
        </div>
        <details className="group">
          <summary className="focus-ring flex min-h-11 cursor-pointer items-center rounded text-body-sm font-semibold text-navy-900 underline underline-offset-2">Lihat semua langkah</summary>
          <Steps progress={progress} compact={false} className="mt-2" forceVertical />
        </details>
      </div>
      <Steps progress={progress} compact={compact} className={cn("hidden md:grid", className)} />
    </>
  );
}

function Steps({ progress, compact, className, forceVertical = false }: { progress: ProgressState; compact: boolean; className?: string; forceVertical?: boolean }) {
  return (
    <ol aria-label={`Progres persiapan: ${progress.done} dari ${progress.steps.length} langkah selesai`} className={cn("grid gap-0", forceVertical ? "grid-cols-1" : compact ? "grid-cols-1 sm:grid-cols-8" : "grid-cols-1 md:grid-cols-8", className)}>
      {progress.steps.map((s, i) => {
        const last = i === progress.steps.length - 1;
        return (
          <li key={s.label} className={cn("relative flex gap-3 pb-4", forceVertical ? "" : compact ? "sm:flex-col sm:items-center sm:pb-0 sm:text-center" : "md:flex-col md:items-center md:pb-0 md:text-center")}>
            {!last ? (
              <span
                aria-hidden
                className={cn(
                  "absolute left-[13px] top-7 h-[calc(100%-20px)] w-0.5",
                  forceVertical ? "" : compact ? "sm:left-[calc(50%+16px)] sm:top-[13px] sm:h-0.5 sm:w-[calc(100%-32px)]" : "md:left-[calc(50%+16px)] md:top-[13px] md:h-0.5 md:w-[calc(100%-32px)]",
                  s.state === "done" ? "bg-success" : "bg-gray-200",
                )}
              />
            ) : null}
            <span
              aria-hidden
              className={cn(
                "relative z-[1] flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-caption font-bold",
                s.state === "done" && "border-success bg-success text-white",
                s.state === "current" && "border-gold-500 bg-gold-200 text-navy-900",
                s.state === "todo" && "border-gray-200 bg-surface text-fg-muted",
                progress.stopped && s.state !== "done" && "border-dashed",
              )}
            >
              {s.state === "done" ? <Check className="size-4" strokeWidth={3} /> : i + 1}
            </span>
            <span className={cn("pt-0.5 text-body-sm", !forceVertical && "md:pt-2 md:text-caption", s.state === "current" ? "font-semibold text-fg" : s.state === "done" ? "text-fg" : "text-fg-muted", compact && "sm:pt-2 sm:text-caption")}>
              {s.label}
              <span className="sr-only">{s.state === "done" ? " — selesai" : s.state === "current" ? " — sedang berjalan" : " — belum"}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
