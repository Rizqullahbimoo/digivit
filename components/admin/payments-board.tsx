"use client";

import { CircleCheck, CircleX, FileImage, Inbox, ReceiptText, SearchX } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge, PaymentStatusBadge, PaymentTransactionBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Select } from "@/components/ui/field";
import { verifyPayment } from "@/lib/actions/admin";
import type { OrderListItem, PaymentListItem } from "@/lib/data/repo";
import { daysUntil, hLabel } from "@/lib/domain/dates";
import { formatDate, formatRupiah, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ActionDialog } from "./action-dialog";

type Tab = "verify" | "near" | "all";
const METHOD = { gateway: "Midtrans", qris_static: "QRIS statis" } as const;
const TYPE = { dp: "DP 50%", settlement: "Pelunasan" } as const;

export function PaymentsBoard({ payments, nearOrders, initialTab }: { payments: PaymentListItem[]; nearOrders: OrderListItem[]; initialTab: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [method, setMethod] = useState<"all" | "gateway" | "qris_static">("all");
  const [deciding, setDeciding] = useState<{ p: PaymentListItem; decision: "approve" | "reject" } | null>(null);
  const queue = payments.filter((p) => p.status === "awaiting_verification");
  const all = method === "all" ? payments : payments.filter((p) => p.method === method);

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "verify", label: "Menunggu verifikasi", count: queue.length },
    { id: "near", label: "Belum lunas ≤ H-3", count: nearOrders.length },
    { id: "all", label: "Semua transaksi", count: payments.length },
  ];

  const columns: Column<PaymentListItem>[] = [
    {
      id: "invoice",
      header: "Invoice",
      sortValue: (p) => p.invoice?.invoiceNumber ?? "",
      cell: (p) => (
        <span className="flex flex-col">
          <span className="whitespace-nowrap font-semibold text-fg">{p.invoice?.invoiceNumber ?? "—"}</span>
          <Link href={`/admin/pesanan/${p.order.id}`} className="focus-ring tap-target w-fit rounded text-caption text-navy-900 underline-offset-4 hover:underline">
            {p.order.orderNumber}
          </Link>
        </span>
      ),
    },
    { id: "client", header: "Klien", sortValue: (p) => p.client.name, cell: (p) => <span className="block max-w-44 truncate">{p.client.name}</span> },
    { id: "amount", header: "Nominal", align: "right", sortValue: (p) => p.amount, cell: (p) => <span className="tabular-nums">{formatRupiah(p.amount)}</span> },
    { id: "type", header: "Jenis", sortValue: (p) => p.type, cell: (p) => TYPE[p.type] },
    { id: "method", header: "Metode", sortValue: (p) => p.method, cell: (p) => METHOD[p.method] },
    { id: "status", header: "Status", sortValue: (p) => p.status, cell: (p) => <PaymentTransactionBadge status={p.status} /> },
    {
      id: "date",
      header: "Tanggal bayar",
      sortValue: (p) => p.confirmedAt ?? p.createdAt,
      cell: (p) => (
        <span className="whitespace-nowrap text-caption tabular-nums text-fg-muted">
          {p.confirmedAt && p.status === "paid" ? formatDate(new Date(p.confirmedAt)) : `Jatuh tempo ${formatDate(new Date(p.dueAt), p.order.eventDetails.timezone)}`}
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Tampilan pembayaran" className="flex gap-1 overflow-x-auto rounded-button border border-border bg-surface p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn("focus-ring flex min-h-11 shrink-0 items-center gap-2 rounded-input px-4 text-body-sm font-medium", tab === t.id ? "bg-navy-900 text-white" : "text-fg-muted hover:bg-gray-100 hover:text-fg")}
          >
            {t.label}
            <span className={cn("rounded-pill px-2 text-caption font-semibold tabular-nums", tab === t.id ? "bg-white/15" : "bg-gray-100 text-fg")}>{t.count}</span>
          </button>
        ))}
      </div>

      {tab === "verify" ? (
        queue.length === 0 ? (
          <Card>
            <EmptyState icon={<Inbox />} title="Tidak ada bukti yang menunggu verifikasi" description="Bukti pembayaran QRIS statis dari klien akan muncul di sini." />
          </Card>
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {queue.map((p) => (
              <li key={p.id}>
                <Card className="flex h-full flex-col gap-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col">
                      <p className="text-caption text-fg-muted">{p.invoice?.invoiceNumber}</p>
                      <Link href={`/admin/pesanan/${p.order.id}`} className="focus-ring tap-target w-fit rounded text-body font-semibold text-navy-900 underline-offset-4 hover:underline">
                        {p.order.orderNumber}
                      </Link>
                      <p className="text-body-sm text-fg-body">{p.order.eventDetails.name}</p>
                    </div>
                    <Badge tone="info">{TYPE[p.type]}</Badge>
                  </div>
                  {p.hasProof ? (
                    <a href={`/api/admin/pembayaran/${p.id}/bukti`} target="_blank" rel="noopener" className="focus-ring group relative block aspect-[4/3] overflow-hidden rounded-card border border-border bg-gray-50">
                      {/* eslint-disable-next-line @next/next/no-img-element -- gambar privat lewat route admin */}
                      <img src={`/api/admin/pembayaran/${p.id}/bukti`} alt={`Bukti bayar ${p.order.orderNumber}`} className="size-full object-contain" loading="lazy" />
                      <span className="absolute inset-x-0 bottom-0 bg-navy-900/80 px-3 py-2 text-caption font-semibold text-white">Buka ukuran penuh</span>
                    </a>
                  ) : (
                    <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-card border border-dashed border-border-strong bg-gray-50 text-center text-caption text-fg-muted">
                      <FileImage aria-hidden className="size-8" />
                      Bukti bayar contoh (DEMO)
                      <span className="max-w-56">Data seed tidak menyertakan gambar. Bukti dari portal klien tampil di sini.</span>
                    </div>
                  )}
                  <dl className="grid grid-cols-2 gap-3 text-body-sm">
                    <div>
                      <dt className="text-caption text-fg-muted">Nominal seharusnya</dt>
                      <dd className="font-semibold tabular-nums text-fg">{formatRupiah(p.amount)}</dd>
                    </div>
                    <div>
                      <dt className="text-caption text-fg-muted">Diunggah</dt>
                      <dd className="tabular-nums">{formatDate(new Date(p.createdAt))}, {formatTime(new Date(p.createdAt))}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-caption text-fg-muted">Klien</dt>
                      <dd>{p.client.name}</dd>
                    </div>
                  </dl>
                  <div className="mt-auto flex flex-col gap-2 sm:flex-row">
                    <Button className="sm:flex-1" onClick={() => setDeciding({ p, decision: "approve" })}>
                      <CircleCheck />
                      Terima
                    </Button>
                    <Button variant="danger" className="sm:flex-1" onClick={() => setDeciding({ p, decision: "reject" })}>
                      <CircleX />
                      Tolak
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )
      ) : null}

      {tab === "near" ? (
        nearOrders.length === 0 ? (
          <Card>
            <EmptyState icon={<CircleCheck />} title="Tidak ada pesanan belum lunas mendekati hari-H" description="Pesanan yang acaranya ≤ 3 hari lagi dan belum lunas akan muncul di sini." />
          </Card>
        ) : (
          <Card className="divide-y divide-border">
            {nearOrders.map((o) => (
              <Link key={o.id} href={`/admin/pesanan/${o.id}`} className="focus-ring flex min-h-11 flex-col gap-2 p-4 hover:bg-gray-50 sm:flex-row sm:items-center sm:justify-between">
                <span className="flex flex-col">
                  <span className="font-semibold text-navy-900">
                    {o.orderNumber} · {o.eventDetails.name}
                  </span>
                  <span className="text-caption text-fg-muted">
                    {o.client.name} · acara {formatDate(new Date(o.eventDetails.startsAt), o.eventDetails.timezone)} ({hLabel(daysUntil(o.eventDetails.startsAt, o.eventDetails.timezone))})
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="text-body-sm tabular-nums">Sisa {formatRupiah(o.totalAmount - o.dpAmount)}</span>
                  <PaymentStatusBadge status={o.paymentStatus} />
                </span>
              </Link>
            ))}
          </Card>
        )
      ) : null}

      {tab === "all" ? (
        <Card className="p-4 sm:p-5">
          <DataTable
            caption="Semua transaksi pembayaran"
            rows={all}
            columns={columns}
            rowKey={(p) => p.id}
            pageSize={15}
            searchText={(p) => `${p.invoice?.invoiceNumber ?? ""} ${p.order.orderNumber} ${p.client.name}`}
            searchPlaceholder="Cari invoice, pesanan, klien"
            toolbar={
              <Field label="Metode" className="sm:w-48">
                <Select value={method} onChange={(e) => setMethod(e.target.value as typeof method)}>
                  <option value="all">Semua metode</option>
                  <option value="gateway">Midtrans</option>
                  <option value="qris_static">QRIS statis</option>
                </Select>
              </Field>
            }
            rowActions={(p) => (
              <>
                <DropdownMenuItem asChild>
                  <Link href={`/admin/pesanan/${p.order.id}`}>
                    <ReceiptText />
                    Buka pesanan
                  </Link>
                </DropdownMenuItem>
                {p.status === "awaiting_verification" ? (
                  <DropdownMenuItem onSelect={() => setDeciding({ p, decision: "approve" })}>
                    <CircleCheck />
                    Verifikasi
                  </DropdownMenuItem>
                ) : null}
              </>
            )}
            mobileCard={(p) => (
              <div className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-caption text-fg-muted">{p.invoice?.invoiceNumber}</span>
                  <PaymentTransactionBadge status={p.status} />
                </span>
                <span className="font-semibold text-fg">
                  {TYPE[p.type]} · {formatRupiah(p.amount)}
                </span>
                <span className="text-caption text-fg-muted">
                  {p.order.orderNumber} · {p.client.name} · {METHOD[p.method]}
                </span>
              </div>
            )}
            empty={<EmptyState compact icon={<SearchX />} title="Tidak ada transaksi" description="Ubah filter metode." />}
            noResults={(q) => <EmptyState compact icon={<SearchX />} title="Tidak ditemukan" description={`Tidak ada transaksi yang cocok dengan “${q}”.`} />}
          />
        </Card>
      ) : null}

      {deciding ? (
        <ActionDialog
          open
          onOpenChange={(o) => !o && setDeciding(null)}
          title={deciding.decision === "approve" ? "Terima pembayaran ini?" : "Tolak bukti pembayaran?"}
          description={
            deciding.decision === "approve"
              ? `${TYPE[deciding.p.type]} ${formatRupiah(deciding.p.amount)} untuk ${deciding.p.order.orderNumber}. Pastikan dana sudah masuk ke rekening dengan nominal yang sama. Verifikasi tercatat atas nama Anda.`
              : "Klien diminta mengunggah ulang bukti. Alasan ditampilkan kepada klien."
          }
          icon={deciding.decision === "approve" ? <CircleCheck /> : <CircleX />}
          confirmLabel={deciding.decision === "approve" ? "Ya, Dana Sudah Masuk" : "Tolak Bukti"}
          loadingLabel="Menyimpan…"
          confirmVariant={deciding.decision === "approve" ? "primary" : "danger"}
          note={deciding.decision === "reject" ? { label: "Alasan penolakan", required: true, placeholder: "Contoh: nominal tidak sesuai, bukti tidak terbaca." } : undefined}
          onSubmit={(note) => verifyPayment({ paymentId: deciding.p.id, decision: deciding.decision, reason: note })}
        />
      ) : null}
    </div>
  );
}
