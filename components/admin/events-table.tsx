"use client";

import { CalendarPlus, Eye, Pencil, SearchX } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge, OrderStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Select } from "@/components/ui/field";
import type { EventListItem } from "@/lib/data/repo";
import { daysUntil, hLabel } from "@/lib/domain/dates";
import { EVENT_STATUS, EVENT_TYPE_LABEL } from "@/lib/domain/labels";
import type { DigivitEvent } from "@/lib/domain/types";
import { formatDate, formatTime } from "@/lib/format";

type StatusFilter = DigivitEvent["status"] | "all" | "upcoming";

export function EventsTable({ events }: { events: EventListItem[] }) {
  const [status, setStatus] = useState<StatusFilter>("all");
  const rows = useMemo(
    () =>
      events.filter((e) => {
        if (status === "all") return e.status !== "archived";
        if (status === "upcoming") return !e.hasStarted && e.status !== "archived";
        return e.status === status;
      }),
    [events, status],
  );

  const columns: Column<EventListItem>[] = [
    {
      id: "name",
      header: "Acara",
      sortValue: (e) => e.name,
      cell: (e) => (
        <span className="flex flex-col">
          <Link href={`/admin/acara/${e.id}`} className="focus-ring tap-target max-w-72 truncate rounded font-semibold text-navy-900 underline-offset-4 hover:underline">
            {e.name}
          </Link>
          <span className="text-caption text-fg-muted">{EVENT_TYPE_LABEL[e.type]} · {e.clientName}</span>
        </span>
      ),
    },
    {
      id: "date",
      header: "Tanggal",
      sortValue: (e) => e.startsAt,
      cell: (e) => (
        <span className="flex flex-col whitespace-nowrap tabular-nums">
          {formatDate(new Date(e.startsAt), e.timezone)}
          <span className="text-caption text-fg-muted">
            {formatTime(new Date(e.startsAt), e.timezone)} · {hLabel(daysUntil(e.startsAt, e.timezone))}
          </span>
        </span>
      ),
    },
    { id: "venue", header: "Lokasi", sortValue: (e) => e.venueName, cell: (e) => <span className="block max-w-48 truncate">{e.venueName}</span> },
    { id: "guests", header: "Tamu", align: "right", sortValue: (e) => e.stats.invited, cell: (e) => <span className="tabular-nums">{e.stats.invited}</span> },
    {
      id: "present",
      header: "Hadir",
      align: "right",
      sortValue: (e) => e.stats.checkedIn,
      cell: (e) => (
        <span className="tabular-nums">
          {e.stats.checkedIn}
          {e.stats.walkin ? <span className="text-caption text-fg-muted"> (+{e.stats.walkin} walk-in)</span> : null}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      sortValue: (e) => e.status,
      cell: (e) => (
        <span className="flex flex-col items-start gap-1">
          <Badge tone={EVENT_STATUS[e.status].tone}>{EVENT_STATUS[e.status].label}</Badge>
          {e.order ? <OrderStatusBadge status={e.order.status} /> : null}
        </span>
      ),
    },
  ];

  return (
    <Card className="p-4 sm:p-5">
      <DataTable
        caption="Daftar acara"
        rows={rows}
        columns={columns}
        rowKey={(e) => e.id}
        pageSize={10}
        searchText={(e) => `${e.name} ${e.clientName} ${e.venueName}`}
        searchPlaceholder="Cari acara, klien, lokasi"
        toolbar={
          <Field label="Tampilkan" className="sm:w-56">
            <Select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
              <option value="all">Semua (tanpa arsip)</option>
              <option value="upcoming">Mendatang</option>
              <option value="active">Aktif</option>
              <option value="draft">Draf</option>
              <option value="finished">Selesai</option>
              <option value="archived">Diarsipkan</option>
            </Select>
          </Field>
        }
        rowActions={(e) => (
          <>
            <DropdownMenuItem asChild>
              <Link href={`/admin/acara/${e.id}`}>
                <Eye />
                Buka acara
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={`/admin/acara/${e.id}/edit`}>
                <Pencil />
                Edit detail
              </Link>
            </DropdownMenuItem>
          </>
        )}
        mobileCard={(e) => (
          <Link href={`/admin/acara/${e.id}`} className="focus-ring flex flex-col gap-2 rounded-card">
            <span className="flex flex-wrap items-center gap-2">
              <Badge tone={EVENT_STATUS[e.status].tone}>{EVENT_STATUS[e.status].label}</Badge>
              <span className="text-caption font-semibold text-fg-muted">{hLabel(daysUntil(e.startsAt, e.timezone))}</span>
            </span>
            <span className="text-body font-semibold text-fg">{e.name}</span>
            <span className="text-caption text-fg-muted">
              {formatDate(new Date(e.startsAt), e.timezone)}, {formatTime(new Date(e.startsAt), e.timezone)} · {e.venueName}
            </span>
            <span className="text-body-sm text-fg-body">
              <span className="font-semibold tabular-nums">{e.stats.invited}</span> tamu · <span className="font-semibold tabular-nums">{e.stats.checkedIn}</span> hadir
            </span>
          </Link>
        )}
        empty={
          status === "all" ? (
            <EmptyState
              compact
              icon={<CalendarPlus />}
              title="Belum ada acara"
              description="Buat acara pertama atau setujui pesanan yang masuk."
              action={
                <Button asChild>
                  <Link href="/admin/acara/baru">Buat Acara</Link>
                </Button>
              }
            />
          ) : (
            <EmptyState compact icon={<SearchX />} title="Tidak ada acara dengan status ini" description="Pilih status lain." action={<Button variant="secondary" onClick={() => setStatus("all")}>Tampilkan semua</Button>} />
          )
        }
        noResults={(q) => <EmptyState compact icon={<SearchX />} title="Acara tidak ditemukan" description={`Tidak ada acara yang cocok dengan “${q}”.`} />}
      />
    </Card>
  );
}
