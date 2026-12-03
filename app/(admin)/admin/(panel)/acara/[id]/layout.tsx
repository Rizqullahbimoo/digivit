import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EventTabs } from "@/components/admin/event-tabs";
import { DemoTag } from "@/components/admin/page-header";
import { Badge, OrderStatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/state";
import { getEventHeader } from "@/lib/data/repo";
import { daysUntil, hLabel } from "@/lib/domain/dates";
import { EVENT_STATUS } from "@/lib/domain/labels";
import { formatDate, formatTime } from "@/lib/format";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export default function EventLayout({ children, params }: LayoutProps<"/admin/acara/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col">
      <div className="border-b border-border bg-surface">
        <div className="flex flex-col gap-3 px-4 pt-4 sm:px-6 lg:px-8 lg:pt-6">
          <Link href="/admin/acara" className="focus-ring -ml-2 inline-flex min-h-11 w-fit items-center gap-1 rounded-button px-2 text-body-sm font-medium text-fg-muted hover:text-navy-900">
            <ChevronLeft aria-hidden className="size-4" />
            Semua acara
          </Link>
          <Suspense fallback={<HeaderSkeleton />}>
            <EventHeader params={params} />
          </Suspense>
        </div>
        <Suspense fallback={<div className="h-12" />}>
          <TabsFor params={params} />
        </Suspense>
      </div>
      {children}
    </div>
  );
}

async function EventHeader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const h = await getEventHeader(id);
  if (!h) notFound();
  const { event: e, order } = h;
  const start = new Date(e.startsAt);
  return (
    <div className="flex flex-col gap-2 pb-1">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={EVENT_STATUS[e.status].tone}>{EVENT_STATUS[e.status].label}</Badge>
        {order ? (
          <Link href={`/admin/pesanan/${order.id}`} className="focus-ring inline-flex min-h-11 items-center gap-2 rounded text-caption font-semibold text-navy-900 underline-offset-4 hover:underline">
            {order.orderNumber}
            <OrderStatusBadge status={order.status} />
          </Link>
        ) : (
          <Badge>Tanpa pesanan portal</Badge>
        )}
        <DemoTag />
      </div>
      <h1 className="text-h2 text-fg [overflow-wrap:anywhere]">{e.name}</h1>
      <p className="text-body-sm text-fg-muted">
        {formatDate(start, e.timezone)} · {formatTime(start, e.timezone)} · {hLabel(daysUntil(e.startsAt, e.timezone))} · {e.venueName}
      </p>
    </div>
  );
}

async function TabsFor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EventTabs eventId={id} />;
}

function HeaderSkeleton() {
  return (
    <div className="flex flex-col gap-2 pb-1">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-9 w-80 max-w-full" />
      <Skeleton className="h-5 w-96 max-w-full" />
    </div>
  );
}
