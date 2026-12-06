"use client";

import { Download, History, KeyRound, Pencil, Plus, Share2, SearchX, Trash2, Upload, UserPlus } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge, CheckinStatusBadge, DeliveryStatusBadge, RsvpStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";
import { deleteGuest, regenerateGuestCode } from "@/lib/actions/admin";
import type { GuestRow } from "@/lib/data/repo";
import { localDateKey } from "@/lib/domain/dates";
import { matchesGuestFilters, NO_GUEST_FILTERS, type GuestFilters } from "@/lib/domain/guest-filter";
import { CATEGORY_TONE, CHECKIN_METHOD_LABEL } from "@/lib/domain/labels";
import { formatPhone } from "@/lib/domain/phone";
import type { GuestCategory } from "@/lib/domain/types";
import { formatDate, formatTime, type EventTimezone } from "@/lib/format";
import { ActionDialog } from "../action-dialog";
import { CategoryDialog } from "./category-dialog";
import { GuestFormDialog } from "./guest-form-dialog";
import { GuestImportDialog } from "./guest-import-dialog";
import { GuestShareDialog } from "./guest-share-dialog";

type Filters = GuestFilters;
const NO_FILTERS = NO_GUEST_FILTERS;

export type GuestManagerProps = {
  eventId: string;
  appUrl: string;
  guests: GuestRow[];
  categories: GuestCategory[];
  defaultCompanions: number;
  timezone: EventTimezone;
  eventName: string;
  eventDateLabel: string;
  quota: number | null;
};

export function GuestManager(props: GuestManagerProps) {
  const { eventId, guests, categories, timezone } = props;
  const [f, setF] = useState<Filters>(NO_FILTERS);
  const [editing, setEditing] = useState<GuestRow | "new" | null>(null);
  const [sharing, setSharing] = useState<GuestRow | null>(null);
  const [history, setHistory] = useState<GuestRow | null>(null);
  const [confirming, setConfirming] = useState<{ kind: "regen" | "delete"; guest: GuestRow } | null>(null);
  const set = (k: keyof Filters, v: string) => setF((s) => ({ ...s, [k]: v }));

  const rows = useMemo(
    () =>
      guests.filter((g) => matchesGuestFilters(g, f, timezone)),
    [guests, f, timezone],
  );
  const filtersActive = JSON.stringify(f) !== JSON.stringify(NO_FILTERS);
  const invitedCount = guests.filter((g) => g.source === "invited").length;
  const exportQuery = new URLSearchParams(Object.entries(f).filter(([, v]) => v && v !== "all")).toString();

  const columns: Column<GuestRow>[] = [
    {
      id: "name",
      header: "Nama",
      sortValue: (g) => g.name.toLowerCase(),
      cell: (g) => (
        <span className="flex flex-col">
          <span className="max-w-56 truncate font-semibold text-fg">{g.name}</span>
          <span className="max-w-56 truncate text-caption text-fg-muted">{g.institution ?? (g.source === "walkin" ? "Walk-in" : "—")}</span>
        </span>
      ),
    },
    { id: "phone", header: "WhatsApp", sortValue: (g) => g.phone ?? "", cell: (g) => <span className="whitespace-nowrap tabular-nums">{g.phone ? formatPhone(g.phone) : g.email ?? "—"}</span> },
    {
      id: "category",
      header: "Kategori",
      sortValue: (g) => g.category?.name ?? "",
      cell: (g) => (g.category ? <Badge tone={CATEGORY_TONE[g.category.color]}>{g.category.name}</Badge> : g.source === "walkin" ? <Badge tone="info">Walk-in</Badge> : <span className="text-fg-muted">—</span>),
    },
    {
      id: "rsvp",
      header: "RSVP",
      sortValue: (g) => g.rsvpStatus,
      cell: (g) =>
        g.source === "walkin" ? (
          <span className="text-fg-muted">—</span>
        ) : (
          <span className="flex max-w-56 flex-col gap-1">
            <RsvpStatusBadge status={g.rsvpStatus} />
            <RsvpMessage text={g.rsvpMessage} />
          </span>
        ),
    },
    {
      id: "delivery",
      header: "Undangan",
      sortValue: (g) => g.delivery?.status ?? "",
      cell: (g) => (g.delivery ? <DeliveryStatusBadge status={g.delivery.status} /> : <span className="text-caption text-fg-muted">{g.source === "walkin" ? "—" : "Belum dikirim"}</span>),
    },
    {
      id: "attendance",
      header: "Kehadiran",
      sortValue: (g) => g.checkedInAt ?? "",
      cell: (g) =>
        g.checkedInAt ? (
          <span className="flex flex-col items-start gap-0.5">
            <CheckinStatusBadge status="valid" />
            <span className="text-caption tabular-nums text-fg-muted">
              {formatTime(new Date(g.checkedInAt), timezone)}
              {localDateKey(g.checkedInAt, timezone) !== localDateKey(new Date().toISOString(), timezone) ? `, ${formatDate(new Date(g.checkedInAt), timezone)}` : ""}
            </span>
          </span>
        ) : (
          <Badge>Belum hadir</Badge>
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {props.quota !== null && invitedCount > props.quota ? (
        <Banner tone="warning" title={`Jumlah tamu (${invitedCount}) melebihi kuota paket (${props.quota})`}>
          Aturan kuota (peringatan atau blokir) belum diputuskan. Saat ini sistem hanya memberi peringatan.
        </Banner>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => setEditing("new")}>
          <UserPlus />
          Tambah Tamu
        </Button>
        <GuestImportDialog eventId={eventId} trigger={<Button variant="secondary"><Upload />Impor Excel</Button>} />
        <Button asChild variant="secondary">
          <a href={`/api/admin/acara/${eventId}/ekspor?format=xlsx${exportQuery ? `&${exportQuery}` : ""}`} download>
            <Download />
            Ekspor Excel
          </a>
        </Button>
        <CategoryDialog eventId={eventId} trigger={<Button variant="tertiary"><Plus />Kategori</Button>} />
        <p className="ml-auto text-body-sm text-fg-muted">
          <span className="font-semibold text-fg tabular-nums">{invitedCount}</span> undangan
          {props.quota !== null ? <> dari kuota <span className="font-semibold text-fg tabular-nums">{props.quota}</span></> : null} ·{" "}
          <span className="font-semibold text-fg tabular-nums">{guests.length - invitedCount}</span> walk-in
        </p>
      </div>

      <Card className="p-4 sm:p-5">
        <DataTable
          caption="Daftar tamu"
          rows={rows}
          columns={columns}
          rowKey={(g) => g.id}
          pageSize={15}
          searchText={(g) => `${g.name} ${g.institution ?? ""} ${g.phone ?? ""} ${g.phone ? formatPhone(g.phone) : ""} ${g.email ?? ""}`}
          searchPlaceholder="Cari nama, instansi, nomor"
          toolbar={
            <div className="grid w-full grid-cols-2 gap-3 md:grid-cols-3 xl:flex xl:w-auto xl:flex-wrap">
              <Field label="Kategori" className="xl:w-40">
                <Select value={f.category} onChange={(e) => set("category", e.target.value)}>
                  <option value="all">Semua</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                  <option value="none">Tanpa kategori</option>
                </Select>
              </Field>
              <Field label="RSVP" className="xl:w-40">
                <Select value={f.rsvp} onChange={(e) => set("rsvp", e.target.value)}>
                  <option value="all">Semua</option>
                  <option value="attending">Hadir</option>
                  <option value="not_attending">Tidak hadir</option>
                  <option value="pending">Belum merespons</option>
                </Select>
              </Field>
              <Field label="Kehadiran" className="xl:w-36">
                <Select value={f.attendance} onChange={(e) => set("attendance", e.target.value)}>
                  <option value="all">Semua</option>
                  <option value="present">Sudah hadir</option>
                  <option value="absent">Belum hadir</option>
                </Select>
              </Field>
              <Field label="Sumber" className="xl:w-36">
                <Select value={f.source} onChange={(e) => set("source", e.target.value)}>
                  <option value="all">Semua</option>
                  <option value="invited">Undangan</option>
                  <option value="walkin">Walk-in</option>
                </Select>
              </Field>
              <Field label="Hadir dari jam" className="xl:w-32">
                <Input type="time" value={f.from} onChange={(e) => set("from", e.target.value)} />
              </Field>
              <Field label="Sampai jam" className="xl:w-32">
                <Input type="time" value={f.to} onChange={(e) => set("to", e.target.value)} />
              </Field>
            </div>
          }
          rowActions={(g) => (
            <>
              <DropdownMenuItem onSelect={() => setEditing(g)}>
                <Pencil />
                Edit data
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setSharing(g)}>
                <Share2 />
                Link, QR & WhatsApp
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setHistory(g)}>
                <History />
                Riwayat check-in
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setConfirming({ kind: "regen", guest: g })}>
                <KeyRound />
                Buat ulang kode
              </DropdownMenuItem>
              <DropdownMenuItem destructive onSelect={() => setConfirming({ kind: "delete", guest: g })}>
                <Trash2 />
                Hapus tamu
              </DropdownMenuItem>
            </>
          )}
          mobileCard={(g) => (
            <div className="flex flex-col gap-2">
              <span className="flex flex-col">
                <span className="text-body font-semibold text-fg">{g.name}</span>
                <span className="text-caption text-fg-muted">
                  {g.institution ?? (g.source === "walkin" ? "Walk-in" : "—")}
                  {g.phone ? ` · ${formatPhone(g.phone)}` : ""}
                </span>
              </span>
              <span className="flex flex-wrap gap-1.5">
                {g.category ? <Badge tone={CATEGORY_TONE[g.category.color]}>{g.category.name}</Badge> : null}
                {g.source === "walkin" ? <Badge tone="info">Walk-in</Badge> : <RsvpStatusBadge status={g.rsvpStatus} />}
                {g.checkedInAt ? <Badge tone="success">Hadir {formatTime(new Date(g.checkedInAt), timezone)}</Badge> : <Badge>Belum hadir</Badge>}
                {g.delivery ? <DeliveryStatusBadge status={g.delivery.status} /> : null}
              </span>
              <RsvpMessage text={g.rsvpMessage} />
            </div>
          )}
          empty={
            filtersActive ? (
              <EmptyState compact icon={<SearchX />} title="Tidak ada tamu dengan filter ini" description="Ubah atau hapus filter." action={<Button variant="secondary" onClick={() => setF(NO_FILTERS)}>Hapus filter</Button>} />
            ) : (
              <EmptyState
                compact
                icon={<UserPlus />}
                title="Belum ada tamu"
                description="Tambahkan tamu satu per satu atau impor dari file Excel."
                action={<Button onClick={() => setEditing("new")}>Tambah Tamu</Button>}
                secondaryAction={<GuestImportDialog eventId={eventId} trigger={<Button variant="secondary">Impor Excel</Button>} />}
              />
            )
          }
          noResults={(q) => <EmptyState compact icon={<SearchX />} title="Tamu tidak ditemukan" description={`Tidak ada tamu yang cocok dengan “${q}”.`} />}
        />
      </Card>

      <GuestFormDialog
        eventId={eventId}
        guest={editing === "new" ? null : editing}
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        categories={categories}
        defaultCompanions={props.defaultCompanions}
      />
      <GuestShareDialog guest={sharing} onClose={() => setSharing(null)} appUrl={props.appUrl} eventName={props.eventName} eventDateLabel={props.eventDateLabel} />
      <GuestConfirm pending={confirming} onClose={() => setConfirming(null)} />
      <Dialog open={history !== null} onOpenChange={(o) => !o && setHistory(null)}>
        <DialogContent>
          <DialogHeader icon={<History />}>
            <DialogTitle>Riwayat check-in</DialogTitle>
            <DialogDescription>{history?.name}</DialogDescription>
          </DialogHeader>
          {history && history.checkinHistory.length ? (
            <ol className="flex flex-col divide-y divide-border">
              {history.checkinHistory.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-body-sm">
                  <span className="tabular-nums">
                    {formatDate(new Date(c.at), timezone)}, {formatTime(new Date(c.at), timezone)}
                    <span className="block text-caption text-fg-muted">
                      {CHECKIN_METHOD_LABEL[c.method]}
                      {c.wasOffline ? " · offline" : ""}
                      {c.cancelledBy ? ` · dibatalkan ${c.cancelledBy}` : ""}
                    </span>
                  </span>
                  <CheckinStatusBadge status={c.status} />
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-body-sm text-fg-muted">Belum ada pemindaian untuk tamu ini.</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function GuestConfirm({ pending, onClose }: { pending: { kind: "regen" | "delete"; guest: GuestRow } | null; onClose: () => void }) {
  const g = pending?.guest;
  const present = Boolean(g?.checkedInAt);
  if (pending?.kind === "regen" && g) {
    return (
      <ActionDialog
        open
        onOpenChange={(o) => !o && onClose()}
        title="Buat ulang kode undangan?"
        description={`Link dan QR lama milik ${g.name} langsung tidak berlaku. Gunakan bila link bocor atau dikirim ke orang yang salah, lalu kirim link baru ke tamu.`}
        icon={<KeyRound />}
        confirmLabel="Buat Kode Baru"
        loadingLabel="Membuat…"
        onSubmit={() => regenerateGuestCode(g.id)}
      />
    );
  }
  if (pending?.kind === "delete" && g) {
    return (
      <ActionDialog
        open
        onOpenChange={(o) => !o && onClose()}
        title={present ? "Tamu ini sudah check-in. Tetap hapus?" : "Hapus tamu?"}
        description={
          present
            ? `${g.name} tercatat hadir. Menghapus tamu juga menghapus data kehadirannya dari laporan. Tindakan ini tidak bisa dibatalkan.`
            : `${g.name} dihapus beserta link dan QR-nya. Tindakan ini tidak bisa dibatalkan.`
        }
        icon={<Trash2 />}
        confirmLabel="Hapus Tamu"
        loadingLabel="Menghapus…"
        confirmVariant="danger"
        onSubmit={() => deleteGuest(g.id)}
      />
    );
  }
  return null;
}

/** Pesan tamu dari RSVP (hanya penyelenggara yang melihat). */
function RsvpMessage({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <span className="line-clamp-3 text-caption italic text-fg-body" title={text}>
      <span className="sr-only">Pesan tamu: </span>&ldquo;{text}&rdquo;
    </span>
  );
}
