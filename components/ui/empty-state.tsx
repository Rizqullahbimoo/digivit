import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Empty state (prompt desain 4.8): ilustrasi/ikon minimalis, judul, penjelasan, CTA.
 * Ilustrasi garis tipis memakai bentuk "bingkai + titik" dari logo agar konsisten dengan brand.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryAction,
  className,
  compact = false,
}: {
  icon: ReactNode;
  title: string;
  description: ReactNode;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center text-center",
        compact ? "gap-3 px-4 py-8" : "gap-4 px-6 py-12",
        className,
      )}
    >
      <div aria-hidden className="relative flex size-20 items-center justify-center">
        <svg viewBox="0 0 80 80" className="absolute inset-0 size-full" fill="none">
          <circle cx="40" cy="40" r="38" className="fill-ivory" />
          <circle cx="40" cy="40" r="38" className="stroke-gold-200" strokeWidth="1.5" strokeDasharray="3 5" />
          <circle cx="66" cy="17" r="4" className="fill-gold-500" />
        </svg>
        <span className="relative text-navy-900 [&_svg]:size-7 [&_svg]:stroke-[1.75]">{icon}</span>
      </div>
      <div className="flex max-w-sm flex-col gap-1.5">
        <h3 className="text-h4 text-fg">{title}</h3>
        <p className="text-body-sm text-fg-muted">{description}</p>
      </div>
      {action || secondaryAction ? (
        <div className="mt-1 flex flex-col items-center gap-2 sm:flex-row">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  );
}
