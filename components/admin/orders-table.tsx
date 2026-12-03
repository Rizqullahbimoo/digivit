"use client";

import { AlertTriangle, Eye, Inbox, SearchX } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge, OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select } from "@/components/ui/field";
import type { OrderListItem } from "@/lib/data/repo";
import { localDateKey } from "@/lib/domain/dates";
import { formatDate, formatRupiah, formatTime } from "@/lib/format";
import { ORDER_STATUS, ORDER_STATUSES, type OrderStatus } from "@/lib/status";

export function OrdersTable({ orders, initialStatus }: { orders: OrderListItem[]; initialStatus: OrderStatus | "all" }) {
  const [status, setStatus] = useState<OrderStatus | "all">(initialStatus);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const rows = useMemo(
    () =>
      orders.filter((o) => {
        if (status !== "all" && o.status !== status) return false;
        const day = localDateKey(o.eventDetails.startsAt, o.eventDetails.timezone);
        if (from && day < from) return false;
        if (to && day > to) return false;
        return true;
      }),
    [orders, status, from, to],
  );

  const columns: Column<OrderListItem>[] = [
    {
      id: "number",
      header: "No. Pesanan",
      sortValue: (o) => o.orderNumber,
      cell: (o) => (
        <span className="flex items-center gap-2">
          <Link href={`/admin/pesanan/${o.id}`} className="focus-ring tap-target rounded font-semibold text-navy-900 underline-offset-4 hover:underline">
            {o.orderNumber}
          </Link>
          {o.isNew ? <Badge tone="gold" dot>Baru</Badge> : null}
        </span>
      ),
    },
    { id: "client", header: "Klien", sortValue: (o) => o.client.name, cell: (o) => <span className="block max-w-48 truncate">{o.client.name}</span> },
    { id: "event", header: "Acara", sortValue: (o) => o.eventDetails.name, cell: (o) => <span className="block max-w-56 truncate">{o.eventDetails.name}</span> },
    {
      id: "date",
      header: "Tanggal Acara",
      sortValue: (o) => o.eventDetails.startsAt,
      cell: (o) => (
        <span className="whitespace-nowrap tabular-nums">
          {formatDate(new Date(o.eventDetails.startsAt), o.eventDetails.timezone)}
          {o.unpaidNearEvent ? (
            <span className="ml-1.5 inline-flex align-middle text-warning-fg" title="Belum lunas, acara ≤ 3 hari lagi">
              <AlertTriangle aria-label="Belum lunas, acara ≤ 3 hari lagi" className="size-4" />
            </span>
          ) : null}
        </span>
      ),
    },
    { id: "package", header: "Paket", sortValue: (o) => o.packageSnapshot.name, cell: (o) => o.packageSnapshot.name },
    { id: "total", header: "Total", align: "right", sortValue: (o) => o.totalAmount, cell: (o) => <span className="tabular-nums">{formatRupiah(o.totalAmount)}</span> },
    { id: "payment", header: "Pembayaran", sortValue: (o) => o.paymentStatus, cell: (o) => <PaymentStatusBadge status={o.paymentStatus} /> },
    { id: "status", header: "Status", sortValue: (o) => o.status, cell: (o) => <OrderStatusBadge status={o.status} /> },
  ];

  const filtersActive = status !== "all" || from || to;

  return (
    <Card className="p-4 sm:p-5">
      <DataTable
        caption="Daftar pesanan"
        rows={rows}
        columns={columns}
        rowKey={(o) => o.id}
        pageSize={10}
        searchText={(o) => `${o.orderNumber} ${o.client.name} ${o.eventDetails.name} ${o.client.institution ?? ""}`}
        searchPlaceholder="Cari nomor, klien, acara"
        toolbar={
          <div className="grid w-full gap-3 sm:grid-cols-3 lg:w-auto lg:grid-cols-[13rem_10rem_10rem]">
            <Field label="Status">
              <Select value={status} onChange={(e) => setStatus(e.target.value as OrderStatus | "all")}>
                <option value="all">Semua status</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {ORDER_STATUS[s].label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Acara dari">
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label="Sampai">
              <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
            </Field>
          </div>
        }
        rowActions={(o) => (
          <DropdownMenuItem asChild>
            <Link href={`/admin/pesanan/${o.id}`}>
              <Eye />
              Lihat detail
            </Link>
          </DropdownMenuItem>
        )}
        mobileCard={(o) => (
          <Link href={`/admin/pesanan/${o.id}`} className="focus-ring flex flex-col gap-2 rounded-card">
            <span className="flex items-start justify-between gap-2">
              <span className="flex flex-col">
                <span className="flex items-center gap-2 text-body-sm font-semibold text-navy-900">
                  {o.orderNumber}
                  {o.isNew ? <Badge tone="gold" dot>Baru</Badge> : null}
                </span>
                <span className="text-body-sm font-medium text-fg">{o.eventDetails.name}</span>
              </span>
              <OrderStatusBadge status={o.status} />
            </span>
            <span className="text-caption text-fg-muted">
              {o.client.name} · {formatDate(new Date(o.eventDetails.startsAt), o.eventDetails.timezone)}, {formatTime(new Date(o.eventDetails.startsAt), o.eventDetails.timezone)}
            </span>
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-body-sm font-semibold tabular-nums text-fg">{formatRupiah(o.totalAmount)}</span>
              <span className="flex items-center gap-2">
                {o.unpaidNearEvent ? <Badge tone="warning">Belum lunas, ≤ H-3</Badge> : null}
                <PaymentStatusBadge status={o.paymentStatus} />
              </span>
            </span>
          </Link>
        )}
        empty={
          filtersActive ? (
            <EmptyState
              compact
              icon={<SearchX />}
              title="Tidak ada pesanan dengan filter ini"
              description="Ubah status atau rentang tanggal."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setStatus("all");
                    setFrom("");
                    setTo("");
                  }}
                >
                  Hapus filter
                </Button>
              }
            />
          ) : (
            <EmptyState compact icon={<Inbox />} title="Belum ada pesanan" description="Pesanan dari portal klien akan muncul di sini." />
          )
        }
        noResults={(q) => <EmptyState compact icon={<SearchX />} title="Pesanan tidak ditemukan" description={`Tidak ada pesanan yang cocok dengan “${q}”.`} />}
      />
    </Card>
  );
}
