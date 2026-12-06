"use client";

import { Download, FileSpreadsheet, Lock, Pencil, Search, Trash2, UserPlus, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { GuestImportDialog } from "@/components/admin/guests/guest-import-dialog";
import { Badge, DeliveryStatusBadge, RsvpStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";
import { notify } from "@/components/ui/toast";
import { deleteClientGuest, importClientGuests, parseClientGuestFile, saveClientGuest, type ClientGuestFormValues } from "@/lib/actions/client";
import type { ClientGuests } from "@/lib/data/client-repo";
import { formatPhone } from "@/lib/domain/phone";
import { formatTime, type EventTimezone } from "@/lib/format";
import type { DeliveryStatus, RsvpStatus } from "@/lib/status";

type Row = ClientGuests["rows"][number];
type Filter = "all" | "attending" | "not_attending" | "pending" | "present";

/** Daftar tamu klien (desain 7.7): cari, filter, tambah/edit/hapus, impor Excel; mobile = kartu. */
export function ClientGuestList({ data, exportHref }: { data: ClientGuests; exportHref: string | null }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const eventMode = data.mode === "event";

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return data.rows.filter((r) => {
      if (term && ![r.name, r.institution ?? "", r.phone ?? "", r.category ?? ""].some((v) => v.toLowerCase().includes(term))) return false;
      if (filter === "present") return Boolean(r.checkedInAt);
      if (filter !== "all") return r.rsvp === filter;
      return true;
    });
  }, [data.rows, q, filter]);

  return (
    <div className="flex flex-col gap-4">
      {!data.canEdit ? (
        <Banner tone="info" icon={<Lock />} title="Daftar tamu dikunci">
          Pratinjau undangan sudah disetujui, jadi perubahan daftar tamu dilakukan oleh admin Digivit. Hubungi admin bila ada tamu yang perlu ditambah atau diubah.
        </Banner>
      ) : null}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Field label="Cari tamu" className="sm:w-72">
            <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nama, instansi, nomor…" leading={<Search />} />
          </Field>
          {eventMode ? (
            <Field label="Tampilkan" className="sm:w-56">
              <Select value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
                <option value="all">Semua tamu</option>
                <option value="attending">RSVP hadir</option>
                <option value="not_attending">RSVP tidak hadir</option>
                <option value="pending">Belum merespons</option>
                <option value="present">Sudah check-in</option>
              </Select>
            </Field>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {data.canEdit ? (
            <>
              <Button onClick={() => setEditing("new")}>
                <UserPlus aria-hidden />
                Tambah Tamu
              </Button>
              <GuestImportDialog
                templateHref="/klien/template-tamu"
                actions={{ parse: (fd) => parseClientGuestFile(data.orderId, fd), commit: (raw) => importClientGuests({ orderId: data.orderId, rows: raw }) }}
                trigger={
                  <Button variant="secondary">
                    <FileSpreadsheet aria-hidden />
                    Impor Excel
                  </Button>
                }
              />
            </>
          ) : null}
          {exportHref ? (
            <Button asChild variant="secondary">
              <a href={exportHref}>
                <Download aria-hidden />
                Unduh Excel
              </a>
            </Button>
          ) : null}
        </div>
      </div>

      <p className="text-body-sm text-fg-muted" aria-live="polite">
        Menampilkan {rows.length} dari {data.rows.length} tamu · kuota paket {data.maxInvites}
        {data.rows.length > data.maxInvites ? <strong className="text-warning-fg"> — melebihi kuota, admin akan meninjau</strong> : null}
      </p>

      {!data.rows.length ? (
        <Card>
          <EmptyState icon={<Users />} title="Belum ada tamu" description={data.canEdit ? "Tambahkan tamu satu per satu atau impor dari Excel." : "Daftar tamu kosong."} />
        </Card>
      ) : !rows.length ? (
        <Card>
          <EmptyState compact icon={<Search />} title="Tidak ada yang cocok" description="Ubah kata kunci atau filter." />
        </Card>
      ) : (
        <>
          {/* Mobile: kartu */}
          <ul className="flex flex-col gap-2 md:hidden">
            {rows.map((r) => (
              <li key={r.key} className="flex flex-col gap-2 rounded-card border border-border bg-surface p-4 shadow-card">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-fg [overflow-wrap:anywhere]">{r.name}</p>
                    <p className="text-caption text-fg-muted">{[r.institution, r.phone ? formatPhone(r.phone) : null].filter(Boolean).join(" · ") || "—"}</p>
                  </div>
                  {data.canEdit ? <RowActions row={r} orderId={data.orderId} onEdit={() => setEditing(r)} /> : null}
                </div>
                <StatusBadges row={r} eventMode={eventMode} timezone={data.timezone} />
              </li>
            ))}
          </ul>
          {/* Desktop: tabel */}
          <div className="hidden overflow-x-auto rounded-card border border-border bg-surface shadow-card md:block">
            <table className="w-full text-left text-body-sm">
              <caption className="sr-only">Daftar tamu</caption>
              <thead className="bg-gray-50 text-caption font-semibold text-fg-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Nama</th>
                  <th scope="col" className="px-4 py-3">WhatsApp</th>
                  <th scope="col" className="px-4 py-3">Kategori</th>
                  {eventMode ? <th scope="col" className="px-4 py-3">Status</th> : null}
                  {data.canEdit ? <th scope="col" className="px-4 py-3 text-right">Aksi</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => (
                  <tr key={r.key}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-fg">{r.name}</p>
                      {r.institution ? <p className="text-caption text-fg-muted">{r.institution}</p> : null}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{r.phone ? formatPhone(r.phone) : <span className="text-fg-muted">—</span>}</td>
                    <td className="px-4 py-3">{r.category ?? <span className="text-fg-muted">—</span>}</td>
                    {eventMode ? (
                      <td className="px-4 py-3">
                        <StatusBadges row={r} eventMode timezone={data.timezone} />
                      </td>
                    ) : null}
                    {data.canEdit ? (
                      <td className="px-4 py-3 text-right">
                        <RowActions row={r} orderId={data.orderId} onEdit={() => setEditing(r)} />
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {editing ? <GuestDialog orderId={data.orderId} row={editing === "new" ? null : editing} withEmail={eventMode} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}

function StatusBadges({ row, eventMode, timezone }: { row: Row; eventMode: boolean; timezone: EventTimezone }) {
  if (!eventMode) return row.category ? <Badge tone="neutral" className="w-fit">{row.category}</Badge> : null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {row.invite ? <DeliveryStatusBadge status={row.invite as DeliveryStatus} /> : <Badge tone="neutral">Belum dikirim</Badge>}
      {row.rsvp ? <RsvpStatusBadge status={row.rsvp as RsvpStatus} /> : null}
      {row.checkedInAt ? (
        <Badge tone="success">
          Hadir {formatTime(new Date(row.checkedInAt), timezone)}
        </Badge>
      ) : null}
      {row.rsvpMessage ? (
        <p className="line-clamp-3 w-full text-caption italic text-fg-body" title={row.rsvpMessage}>
          <span className="sr-only">Pesan tamu: </span>&ldquo;{row.rsvpMessage}&rdquo;
        </p>
      ) : null}
    </div>
  );
}

function RowActions({ row, orderId, onEdit }: { row: Row; orderId: string; onEdit: () => void }) {
  return (
    <div className="flex justify-end gap-1">
      <Button variant="tertiary" size="icon" aria-label={`Edit ${row.name}`} onClick={onEdit}>
        <Pencil />
      </Button>
      <ConfirmDialog
        trigger={
          <Button variant="tertiary" size="icon" aria-label={`Hapus ${row.name}`} className="text-danger-fg">
            <Trash2 />
          </Button>
        }
        icon={<Trash2 />}
        title={`Hapus ${row.name}?`}
        description="Tamu ini dihapus dari daftar undangan."
        confirmLabel="Hapus Tamu"
        loadingLabel="Menghapus…"
        confirmVariant="danger"
        onConfirm={async () => {
          const r = await deleteClientGuest({ orderId, key: row.key });
          if (r.ok) notify.success(r.message);
          else notify.error(r.message);
        }}
      />
    </div>
  );
}

function GuestDialog({ orderId, row, withEmail, onClose }: { orderId: string; row: Row | null; withEmail: boolean; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent>
        <DialogHeader icon={row ? <Pencil /> : <UserPlus />}>
          <DialogTitle>{row ? "Edit tamu" : "Tambah tamu"}</DialogTitle>
          <DialogDescription>Isi nomor WhatsApp agar undangan bisa dikirim. Nomor diubah otomatis ke format +62.</DialogDescription>
        </DialogHeader>
        <form
          id="form-tamu"
          noValidate
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = Object.fromEntries(new FormData(e.currentTarget)) as ClientGuestFormValues;
            setBusy(true);
            const r = await saveClientGuest({ orderId, key: row?.key ?? null, values: f });
            setBusy(false);
            if (!r.ok) {
              setErrors(r.fieldErrors ?? {});
              if (!r.fieldErrors) notify.error(r.message);
              return;
            }
            notify.success(r.message);
            onClose();
          }}
        >
          <Field label="Nama" required error={errors.name}>
            <Input name="name" defaultValue={row?.name ?? ""} maxLength={120} autoFocus />
          </Field>
          <Field label="Nomor WhatsApp" error={errors.phone} hint="Opsional">
            <Input name="phone" type="tel" inputMode="tel" defaultValue={row?.phone ? formatPhone(row.phone) : ""} placeholder="0812-3456-7890" />
          </Field>
          {withEmail ? (
            <Field label="Email" error={errors.email} hint="Opsional">
              <Input name="email" type="email" inputMode="email" defaultValue={row?.email ?? ""} />
            </Field>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Instansi" hint="Opsional" error={errors.institution}>
              <Input name="institution" defaultValue={row?.institution ?? ""} maxLength={120} />
            </Field>
            <Field label="Kategori" hint="Opsional" error={errors.category}>
              <Input name="category" defaultValue={row?.category ?? ""} maxLength={60} placeholder="Keluarga, VIP…" />
            </Field>
          </div>
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" disabled={busy}>Batal</Button>
          </DialogClose>
          <Button type="submit" form="form-tamu" loading={busy} loadingText="Menyimpan…">
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
