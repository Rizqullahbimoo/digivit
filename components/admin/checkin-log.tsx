"use client";

import { Ban, ScanLine, SearchX, WifiOff } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge, CheckinStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Select } from "@/components/ui/field";
import { cancelCheckin } from "@/lib/actions/admin";
import { CHECKIN_METHOD_LABEL } from "@/lib/domain/labels";
import type { Checkin } from "@/lib/domain/types";
import { formatDate, formatTime, type EventTimezone } from "@/lib/format";
import type { CheckinStatus } from "@/lib/status";
import { ActionDialog } from "./action-dialog";

type Row = Checkin & { guestName: string; institution: string | null; source: "invited" | "walkin"; usher: string; hasPhoto: boolean };

export function CheckinLog({ rows, timezone }: { rows: Row[]; timezone: EventTimezone }) {
  const [status, setStatus] = useState<CheckinStatus | "all">("all");
  const [cancelling, setCancelling] = useState<Row | null>(null);
  const filtered = useMemo(() => (status === "all" ? rows : rows.filter((r) => r.status === status)), [rows, status]);
  const counts = { valid: rows.filter((r) => r.status === "valid").length, duplicate: rows.filter((r) => r.status === "duplicate").length, cancelled: rows.filter((r) => r.status === "cancelled").length, offline: rows.filter((r) => r.wasOffline).length };

  const columns: Column<Row>[] = [
    {
      id: "time",
      header: "Waktu",
      sortValue: (r) => r.checkedInAt,
      cell: (r) => (
        <span className="flex flex-col whitespace-nowrap tabular-nums">
          <span className="font-semibold text-navy-900">{formatTime(new Date(r.checkedInAt), timezone)}</span>
          <span className="text-caption text-fg-muted">{formatDate(new Date(r.checkedInAt), timezone)}</span>
        </span>
      ),
    },
    {
      id: "guest",
      header: "Tamu",
      sortValue: (r) => r.guestName,
      cell: (r) => (
        <span className="flex flex-col">
          <span className="font-semibold text-fg">{r.guestName}</span>
          <span className="text-caption text-fg-muted">{r.institution ?? (r.source === "walkin" ? "Walk-in" : "—")}</span>
          {r.hasPhoto ? (
            <a href={`/api/admin/tamu/${r.guestId}/foto`} target="_blank" rel="noreferrer" className="w-fit text-caption font-semibold text-navy-900 underline underline-offset-2">
              Lihat foto selfie
            </a>
          ) : null}
        </span>
      ),
    },
    { id: "method", header: "Metode", sortValue: (r) => r.method, cell: (r) => CHECKIN_METHOD_LABEL[r.method] },
    { id: "usher", header: "Petugas / perangkat", sortValue: (r) => r.usher, cell: (r) => <span className="flex flex-col"><span>{r.usher}</span><span className="text-caption text-fg-muted">{r.deviceId}</span></span> },
    {
      id: "status",
      header: "Status",
      sortValue: (r) => r.status,
      cell: (r) => (
        <span className="flex flex-col items-start gap-1">
          <CheckinStatusBadge status={r.status} />
          {r.wasOffline ? (
            <Badge tone="warning">
              <WifiOff aria-hidden className="size-3" />
              Offline, sinkron {formatTime(new Date(r.recordedAt), timezone)}
            </Badge>
          ) : null}
          {r.cancelledBy ? <span className="text-caption text-fg-muted">oleh {r.cancelledBy}</span> : null}
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Check-in sah", counts.valid],
          ["Scan ganda", counts.duplicate],
          ["Dibatalkan", counts.cancelled],
          ["Tercatat offline", counts.offline],
        ].map(([l, v]) => (
          <Card key={l} className="p-4">
            <p className="text-caption text-fg-muted">{l}</p>
            <p className="text-h4 font-semibold tabular-nums text-fg">{v}</p>
          </Card>
        ))}
      </div>
      <Card className="p-4 sm:p-5">
        <DataTable
          caption="Log check-in"
          rows={filtered}
          columns={columns}
          rowKey={(r) => r.id}
          pageSize={20}
          searchText={(r) => `${r.guestName} ${r.institution ?? ""}`}
          searchPlaceholder="Cari nama tamu"
          toolbar={
            <Field label="Status" className="sm:w-52">
              <Select value={status} onChange={(e) => setStatus(e.target.value as CheckinStatus | "all")}>
                <option value="all">Semua</option>
                <option value="valid">Sudah check-in</option>
                <option value="duplicate">Scan ganda</option>
                <option value="cancelled">Dibatalkan</option>
              </Select>
            </Field>
          }
          rowActions={(r) =>
            r.status === "valid" ? (
              <DropdownMenuItem destructive onSelect={() => setCancelling(r)}>
                <Ban />
                Batalkan check-in
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem disabled>Tidak ada aksi</DropdownMenuItem>
            )
          }
          mobileCard={(r) => (
            <div className="flex flex-col gap-1.5">
              <span className="flex items-center justify-between gap-2">
                <span className="font-semibold tabular-nums text-navy-900">{formatTime(new Date(r.checkedInAt), timezone)}</span>
                <CheckinStatusBadge status={r.status} />
              </span>
              <span className="text-body font-semibold text-fg">{r.guestName}</span>
              <span className="text-caption text-fg-muted">
                {CHECKIN_METHOD_LABEL[r.method]} · {r.usher}
                {r.wasOffline ? " · offline" : ""}
              </span>
            </div>
          )}
          empty={
            status === "all" ? (
              <EmptyState compact icon={<ScanLine />} title="Belum ada check-in" description="Pemindaian usher muncul di sini secara otomatis." />
            ) : (
              <EmptyState compact icon={<SearchX />} title="Tidak ada data dengan status ini" description="Pilih status lain." action={<Button variant="secondary" onClick={() => setStatus("all")}>Tampilkan semua</Button>} />
            )
          }
          noResults={(q) => <EmptyState compact icon={<SearchX />} title="Tidak ditemukan" description={`Tidak ada check-in atas nama “${q}”.`} />}
        />
      </Card>
      {cancelling ? (
        <ActionDialog
          open
          onOpenChange={(o) => !o && setCancelling(null)}
          title="Batalkan check-in?"
          description={`Kehadiran ${cancelling.guestName} pukul ${formatTime(new Date(cancelling.checkedInAt), timezone)} dibatalkan dan tercatat di log. Tamu bisa dipindai ulang.`}
          icon={<Ban />}
          confirmLabel="Batalkan Check-in"
          loadingLabel="Membatalkan…"
          confirmVariant="danger"
          onSubmit={() => cancelCheckin(cancelling.id)}
        />
      ) : null}
    </div>
  );
}
