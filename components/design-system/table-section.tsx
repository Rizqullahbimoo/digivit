"use client";

import { ClipboardList, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/state";
import { notify } from "@/components/ui/toast";
import { DEMO_ORDERS, type DemoOrder } from "@/lib/demo/orders";
import { formatDate, formatRupiah } from "@/lib/format";
import { PAYMENT_STATUS, type PaymentStatus } from "@/lib/status";
import { cn } from "@/lib/utils";
import { Code, Section } from "./section";

const columns: Column<DemoOrder>[] = [
  {
    id: "order",
    header: "Order ID",
    cell: (r) => <span className="font-mono text-[0.8125rem] font-medium text-fg">{r.orderNumber}</span>,
    sortValue: (r) => r.orderNumber,
  },
  {
    id: "client",
    header: "Klien",
    cell: (r) => (
      <span className="flex flex-col">
        <span className="font-medium text-fg">{r.client}</span>
        <span className="text-caption text-fg-muted">{r.event}</span>
      </span>
    ),
    sortValue: (r) => r.client,
  },
  { id: "date", header: "Tanggal", cell: (r) => formatDate(new Date(r.eventDate)), sortValue: (r) => r.eventDate },
  { id: "total", header: "Total", align: "right", cell: (r) => formatRupiah(r.total), sortValue: (r) => r.total },
  { id: "payment", header: "Pembayaran", cell: (r) => <PaymentStatusBadge status={r.payment} /> },
  { id: "status", header: "Status", cell: (r) => <OrderStatusBadge status={r.status} /> },
];

type View = "data" | "loading" | "empty" | "error";

export function TableSection() {
  const [view, setView] = useState<View>("data");
  const [payment, setPayment] = useState<PaymentStatus | "all">("all");

  const rows =
    view === "empty" ? [] : DEMO_ORDERS.filter((o) => payment === "all" || o.payment === payment);

  return (
    <Section
      id="tabel"
      eyebrow="09 · Komponen"
      title="Tabel"
      description={
        <>
          Desktop: header sticky, sorting (klik judul kolom), pencarian, filter, paginasi, menu aksi baris, tinggi baris
          60px. Mobile: list card. Komponen: <Code>components/ui/data-table.tsx</Code>. Data:{" "}
          <strong>DEMO</strong> (<Code>lib/demo/orders.ts</Code>).
        </>
      }
    >
      <div role="group" aria-label="Pratinjau state tabel" className="flex flex-wrap gap-2">
        {(
          [
            ["data", "Dengan data"],
            ["loading", "Loading"],
            ["empty", "Kosong"],
            ["error", "Error"],
          ] as const
        ).map(([v, label]) => (
          <Button
            key={v}
            size="sm"
            variant={view === v ? "primary" : "secondary"}
            aria-pressed={view === v}
            onClick={() => setView(v)}
          >
            {label}
          </Button>
        ))}
      </div>

      <DataTable
        caption="Daftar pesanan (DEMO)"
        rows={rows}
        columns={columns}
        rowKey={(r) => r.id}
        loading={view === "loading"}
        searchText={(r) => `${r.orderNumber} ${r.client} ${r.event}`}
        searchPlaceholder="Cari pesanan atau klien"
        toolbar={
          <div className="flex gap-2 overflow-x-auto pb-1 md:pb-0" role="group" aria-label="Filter pembayaran">
            {(["all", ...Object.keys(PAYMENT_STATUS)] as (PaymentStatus | "all")[]).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={payment === p}
                onClick={() => setPayment(p)}
                className={cn(
                  "focus-ring h-11 shrink-0 rounded-pill border px-4 text-body-sm font-medium transition-colors duration-[120ms]",
                  payment === p
                    ? "border-navy-900 bg-navy-900 text-white"
                    : "border-border-strong bg-white text-fg hover:border-navy-700",
                )}
              >
                {p === "all" ? "Semua" : PAYMENT_STATUS[p].label}
              </button>
            ))}
          </div>
        }
        rowActions={(r) => (
          <>
            <DropdownMenuItem onSelect={() => notify.info(`Membuka detail ${r.orderNumber} (tersedia di Tahap 2).`)}>
              <Eye />
              Lihat detail
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => notify.info(`Edit ${r.orderNumber} tersedia di Tahap 2.`)}>
              <Pencil />
              Edit pesanan
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onSelect={() => notify.warning(`Pembatalan ${r.orderNumber} memerlukan konfirmasi (Tahap 2).`)}>
              <Trash2 />
              Batalkan pesanan
            </DropdownMenuItem>
          </>
        )}
        mobileCard={(r) => (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <p className="text-body font-semibold text-fg">{r.event}</p>
              <p className="text-body-sm text-fg-muted">
                {r.client} · {formatDate(new Date(r.eventDate))}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <OrderStatusBadge status={r.status} />
              <PaymentStatusBadge status={r.payment} />
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3 text-body-sm">
              <span className="font-mono text-[0.8125rem] text-fg-muted">{r.orderNumber}</span>
              <span className="font-semibold tabular-nums text-fg">{formatRupiah(r.total)}</span>
            </div>
          </div>
        )}
        empty={
          <EmptyState
            icon={<ClipboardList />}
            title="Belum ada pesanan"
            description="Pesanan dari klien akan muncul di sini setelah mereka mengirim form pemesanan."
            action={
              <Button onClick={() => notify.info("Halaman katalog paket tersedia di Tahap 4.")}>
                <Plus />
                Bagikan Link Pemesanan
              </Button>
            }
          />
        }
        noResults={(q) => (
          <EmptyState
            compact
            icon={<ClipboardList />}
            title="Pesanan tidak ditemukan"
            description={`Tidak ada pesanan yang cocok dengan "${q}". Coba kata kunci lain.`}
          />
        )}
        error={
          view === "error" ? (
            <ErrorState onRetry={() => { setView("data"); notify.success("Daftar pesanan berhasil dimuat ulang."); }} />
          ) : undefined
        }
      />
    </Section>
  );
}
