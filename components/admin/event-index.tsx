import { ArrowRight, CalendarX } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { daysUntil, hLabel } from "@/lib/domain/dates";
import type { DigivitEvent } from "@/lib/domain/types";
import { formatDate } from "@/lib/format";

/** Daftar acara ringkas untuk menu lintas acara (Tamu, Undangan, Broadcast, Laporan). */
export function EventIndex({ items, tab, actionLabel }: { items: { event: DigivitEvent; meta: ReactNode; badge?: ReactNode }[]; tab: string; actionLabel: string }) {
  if (items.length === 0) {
    return (
      <Card>
        <EmptyState icon={<CalendarX />} title="Belum ada acara" description="Acara muncul di sini setelah pesanan disetujui atau dibuat manual." />
      </Card>
    );
  }
  return (
    <Card className="divide-y divide-border">
      {items.map(({ event: e, meta, badge }) => (
        <Link key={e.id} href={`/admin/acara/${e.id}/${tab}`} className="focus-ring flex min-h-11 flex-col gap-2 p-4 hover:bg-gray-50 md:flex-row md:items-center md:gap-6">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex flex-wrap items-center gap-2">
              <span className="truncate text-body font-semibold text-fg">{e.name}</span>
              {badge}
            </span>
            <span className="text-caption text-fg-muted">
              {formatDate(new Date(e.startsAt), e.timezone)} · {hLabel(daysUntil(e.startsAt, e.timezone))} · {e.venueName}
            </span>
          </span>
          <span className="text-body-sm text-fg-body md:w-72">{meta}</span>
          <span className="flex items-center gap-1 text-body-sm font-semibold text-navy-900">
            {actionLabel}
            <ArrowRight aria-hidden className="size-4" />
          </span>
        </Link>
      ))}
    </Card>
  );
}
