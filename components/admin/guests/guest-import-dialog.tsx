"use client";

import { CircleAlert, CircleCheck, FileSpreadsheet, TriangleAlert, Upload } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Banner } from "@/components/ui/state";
import { notify } from "@/components/ui/toast";
import { commitGuestImport, parseGuestImportFile } from "@/lib/actions/admin";
import type { GuestRowInput, ValidatedRow } from "@/lib/domain/guests";
import type { ActionResult } from "@/lib/domain/types";
import { formatPhone } from "@/lib/domain/phone";

type Step = { kind: "pick" } | { kind: "preview"; fileName: string; raw: GuestRowInput[]; rows: ValidatedRow[] };

/** PRD US-A03 / A6: unggah → pratinjau & validasi → lewati baris bermasalah atau batalkan. */
type ImportActions = {
  parse: (fd: FormData) => Promise<ActionResult<{ raw: GuestRowInput[]; rows: ValidatedRow[] }>>;
  commit: (raw: GuestRowInput[]) => Promise<ActionResult<{ imported: number }>>;
};

/**
 * `actions` opsional: portal klien memakai action miliknya sendiri (kepemilikan dicek di server).
 * Tanpa `actions`, dialog memakai action admin untuk `eventId`.
 */
export function GuestImportDialog({ eventId, trigger, actions, templateHref = "/api/admin/template-impor" }: { eventId?: string; trigger: ReactNode; actions?: ImportActions; templateHref?: string }) {
  const act: ImportActions = actions ?? { parse: (fd) => parseGuestImportFile(eventId!, fd), commit: (raw) => commitGuestImport(eventId!, raw) };
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>({ kind: "pick" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [showOnlyProblems, setShowOnlyProblems] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  function reset() {
    setStep({ kind: "pick" });
    setError(undefined);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(undefined);
    const fd = new FormData();
    fd.set("file", file);
    try {
      const res = await act.parse(fd);
      if (!res.ok || !res.data) {
        setError(res.message);
        return;
      }
      setStep({ kind: "preview", fileName: file.name, raw: res.data.raw, rows: res.data.rows });
    } catch {
      setError("Gagal mengunggah file. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function commit() {
    if (step.kind !== "preview") return;
    setBusy(true);
    const res = await act.commit(step.raw);
    setBusy(false);
    if (!res.ok) {
      notify.error(res.message);
      return;
    }
    notify.success(res.message, actions ? undefined : { description: "Kode unik dan QR sudah dibuat untuk setiap tamu." });
    setOpen(false);
    reset();
  }

  const valid = step.kind === "preview" ? step.rows.filter((r) => r.errors.length === 0) : [];
  const invalid = step.kind === "preview" ? step.rows.filter((r) => r.errors.length > 0) : [];
  const warned = valid.filter((r) => r.warnings.length > 0);
  const shown = step.kind === "preview" ? (showOnlyProblems ? step.rows.filter((r) => r.errors.length || r.warnings.length) : step.rows).slice(0, 200) : [];

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (busy) return;
        setOpen(o);
        if (!o) reset();
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader icon={<FileSpreadsheet />}>
          <DialogTitle>Impor daftar tamu</DialogTitle>
          <DialogDescription>
            {step.kind === "pick" ? "Gunakan template Excel Digivit agar kolom terbaca dengan benar. Format .xlsx atau .csv, maksimal 5 MB." : `Pratinjau ${step.fileName}. Belum ada data yang disimpan.`}
          </DialogDescription>
        </DialogHeader>

        {step.kind === "pick" ? (
          <div className="flex flex-col gap-4">
            <ol className="flex flex-col gap-2 text-body-sm text-fg-body">
              <li>
                1.{" "}
                <a href={templateHref} download className="focus-ring rounded font-semibold text-navy-900 underline underline-offset-4">
                  Unduh template Excel
                </a>{" "}
                lalu isi daftar tamu.
              </li>
              <li>2. Unggah file. Sistem memeriksa nama kosong, format nomor, dan duplikat.</li>
              <li>3. Periksa pratinjau, lalu impor baris yang valid.</li>
            </ol>
            <label
              className="focus-within:ring-ring flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-border-strong bg-gray-50 p-6 text-center hover:border-navy-700 focus-within:ring-[3px] focus-within:ring-navy-800/20"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                onFile(e.dataTransfer.files[0]);
              }}
            >
              <Upload aria-hidden className="size-7 text-navy-900" />
              <span className="text-body-sm font-semibold text-fg">{busy ? "Membaca file…" : "Pilih file atau seret ke sini"}</span>
              <span className="text-caption text-fg-muted">.xlsx atau .csv</span>
              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                className="sr-only"
                disabled={busy}
                onChange={(e) => onFile(e.target.files?.[0])}
              />
            </label>
            {error ? (
              <Banner tone="danger" icon={<CircleAlert />} title="File tidak bisa diproses">
                {error}
              </Banner>
            ) : null}
          </div>
        ) : (
          <div className="flex min-h-0 flex-col gap-4">
            <div className="grid grid-cols-3 gap-3">
              <Summary icon={<CircleCheck />} tone="text-success-fg" label="Siap diimpor" value={valid.length} />
              <Summary icon={<TriangleAlert />} tone="text-warning-fg" label="Dengan catatan" value={warned.length} />
              <Summary icon={<CircleAlert />} tone="text-danger-fg" label="Bermasalah (dilewati)" value={invalid.length} />
            </div>
            <label className="flex min-h-11 items-center gap-2 text-body-sm">
              <input type="checkbox" checked={showOnlyProblems} onChange={(e) => setShowOnlyProblems(e.target.checked)} className="size-5 accent-navy-900" />
              Tampilkan hanya baris bermasalah atau bercatatan
            </label>
            <div className="max-h-[45vh] overflow-auto rounded-card border border-border">
              {shown.length === 0 ? (
                <p className="p-4 text-body-sm text-fg-muted">Tidak ada baris bermasalah. Semua baris siap diimpor.</p>
              ) : (
                <table className="w-full min-w-[40rem] text-left text-body-sm">
                  <caption className="sr-only">Pratinjau hasil validasi impor</caption>
                  <thead className="sticky top-0 z-10 bg-gray-50 text-caption text-fg-muted">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-semibold">Baris</th>
                      <th scope="col" className="px-3 py-2 font-semibold">Nama</th>
                      <th scope="col" className="px-3 py-2 font-semibold">WhatsApp</th>
                      <th scope="col" className="px-3 py-2 font-semibold">Kategori</th>
                      <th scope="col" className="px-3 py-2 font-semibold">Hasil</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {shown.map((r) => (
                      <tr key={r.row} className={r.errors.length ? "bg-danger-bg/40" : undefined}>
                        <td className="px-3 py-2 tabular-nums text-fg-muted">{r.row}</td>
                        <td className="px-3 py-2 font-medium">{r.name || <span className="text-fg-muted">(kosong)</span>}</td>
                        <td className="px-3 py-2 tabular-nums">{r.phone ? formatPhone(r.phone) : r.email ?? "—"}</td>
                        <td className="px-3 py-2">{r.category ?? "—"}</td>
                        <td className="px-3 py-2">
                          {r.errors.length ? (
                            <span className="text-danger-fg">{r.errors.join(" ")}</span>
                          ) : r.warnings.length ? (
                            <span className="text-warning-fg">{r.warnings.join(" ")}</span>
                          ) : (
                            <Badge tone="success">Valid</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            {invalid.length ? <p className="text-body-sm text-fg-muted">Perbaiki baris bermasalah di file lalu unggah ulang, atau lanjutkan dan lewati baris tersebut.</p> : null}
          </div>
        )}

        <DialogFooter>
          {step.kind === "preview" ? (
            <Button variant="secondary" onClick={reset} disabled={busy}>
              Ganti File
            </Button>
          ) : (
            <DialogClose asChild>
              <Button variant="secondary" disabled={busy}>
                Batal
              </Button>
            </DialogClose>
          )}
          {step.kind === "preview" ? (
            <Button onClick={commit} loading={busy} loadingText="Mengimpor…" disabled={valid.length === 0}>
              {invalid.length ? `Lewati ${invalid.length} & Impor ${valid.length} Tamu` : `Impor ${valid.length} Tamu`}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Summary({ icon, tone, label, value }: { icon: ReactNode; tone: string; label: string; value: number }) {
  return (
    <div className="flex flex-col gap-1 rounded-card border border-border p-3">
      <span className={`flex items-center gap-1.5 text-caption font-semibold ${tone} [&_svg]:size-4`}>
        {icon}
        {label}
      </span>
      <span className="text-h4 font-semibold tabular-nums text-fg">{value}</span>
    </div>
  );
}
