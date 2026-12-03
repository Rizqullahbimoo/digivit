"use client";

import { Ban, CheckCircle2, MessageSquareWarning, RotateCcw, Send, ThumbsUp, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Radio, Textarea } from "@/components/ui/field";
import { notify } from "@/components/ui/toast";
import { markOrderSeen, orderAction, saveOrderNotes } from "@/lib/actions/admin";
import type { AdminOrderAction } from "@/lib/domain/orders";
import { ActionDialog } from "./action-dialog";

type Cfg = {
  label: string;
  title: string;
  description: string;
  confirm: string;
  loading: string;
  variant: "primary" | "secondary" | "danger" | "accent";
  icon: React.ReactNode;
  note?: { label: string; required: boolean; placeholder?: string; helper?: string };
  /** Penjelasan nasib DP, tampil bila DP sudah terverifikasi. */
  dpNote?: string;
};

const CFG: Record<AdminOrderAction, Cfg> = {
  approve: {
    label: "Setujui Pesanan",
    title: "Setujui pesanan ini?",
    description: "Acara dibuat otomatis dan daftar tamu dari pesanan dipindahkan ke acara tersebut. Nomor tidak valid tetap disimpan dengan catatan.",
    confirm: "Setujui & Buat Acara",
    loading: "Menyetujui…",
    variant: "primary",
    icon: <CheckCircle2 />,
  },
  request_revision: {
    label: "Minta Revisi",
    title: "Minta klien merevisi pesanan",
    description: "Klien akan melihat catatan ini di portal dan bisa memperbaiki data lalu mengirim ulang.",
    confirm: "Kirim Permintaan Revisi",
    loading: "Mengirim…",
    variant: "secondary",
    icon: <MessageSquareWarning />,
    note: { label: "Catatan revisi", required: true, placeholder: "Contoh: 12 nomor WhatsApp tidak valid di baris 4–15." },
  },
  reject: {
    label: "Tolak",
    title: "Tolak pesanan ini?",
    description: "Pesanan tidak dilanjutkan. Alasan ditampilkan kepada klien. Tindakan ini tidak bisa dibatalkan.",
    dpNote: "DP yang sudah masuk berstatus Perlu Ditinjau (tidak otomatis hangus). Bila penolakan bukan kesalahan klien, DP dikembalikan penuh.",
    confirm: "Tolak Pesanan",
    loading: "Menolak…",
    variant: "danger",
    icon: <XCircle />,
    note: { label: "Alasan penolakan", required: true },
  },
  send_preview: {
    label: "Kirim Pratinjau ke Klien",
    title: "Kirim pratinjau undangan?",
    description: "Pastikan isi undangan sudah lengkap. Status berubah menjadi Menunggu Persetujuan Klien; broadcast baru bisa dikirim setelah klien menyetujui.",
    confirm: "Kirim Pratinjau",
    loading: "Mengirim…",
    variant: "primary",
    icon: <Send />,
  },
  record_client_approval: {
    label: "Catat Persetujuan Klien",
    title: "Catat persetujuan klien",
    description: "Gunakan hanya bila klien menyetujui pratinjau di luar portal (mis. lewat WhatsApp). Persetujuan klien wajib sebelum broadcast.",
    confirm: "Catat Persetujuan",
    loading: "Menyimpan…",
    variant: "primary",
    icon: <ThumbsUp />,
    note: { label: "Bukti persetujuan", required: true, placeholder: "Contoh: Klien menyetujui via WhatsApp, 2 Des 14.05." },
  },
  back_to_processing: {
    label: "Klien Minta Revisi Undangan",
    title: "Kembalikan ke Diproses",
    description: "Gunakan bila klien meminta perubahan pada pratinjau undangan.",
    confirm: "Kembalikan",
    loading: "Menyimpan…",
    variant: "secondary",
    icon: <RotateCcw />,
    note: { label: "Permintaan klien", required: false },
  },
  cancel: {
    label: "Batalkan Pesanan",
    title: "Batalkan pesanan ini?",
    description: "Pembatalan tercatat di riwayat dan tidak bisa dikembalikan. Tagihan yang belum dibayar ditutup.",
    dpNote: "Dibatalkan klien: DP hangus sesuai syarat layanan. Dibatalkan pihak Digivit: DP berstatus Perlu Ditinjau.",
    confirm: "Batalkan Pesanan",
    loading: "Membatalkan…",
    variant: "danger",
    icon: <Ban />,
    note: { label: "Alasan pembatalan", required: true },
  },
};

/** Urutan tampil: aksi utama dulu, aksi destruktif terakhir. */
const ORDER: AdminOrderAction[] = ["approve", "send_preview", "record_client_approval", "request_revision", "back_to_processing", "reject", "cancel"];

export function OrderActions({ orderId, actions, isNew, eventId, hasDp }: { orderId: string; actions: AdminOrderAction[]; isNew: boolean; eventId: string | null; hasDp: boolean }) {
  const router = useRouter();
  const [stoppedBy, setStoppedBy] = useState<"client" | "vendor" | null>(null);
  useEffect(() => {
    if (isNew) markOrderSeen(orderId).then(() => router.refresh());
  }, [isNew, orderId, router]);

  const sorted = ORDER.filter((a) => actions.includes(a));
  return (
    <div className="flex flex-col gap-2">
      {sorted.length === 0 ? <p className="text-body-sm text-fg-muted">Tidak ada aksi admin untuk status ini.</p> : null}
      {sorted.map((a, i) => {
        const c = CFG[a];
        const variant = i === 0 && c.variant !== "danger" ? "primary" : c.variant === "primary" ? "secondary" : c.variant;
        return (
          <ActionDialog
            key={a}
            trigger={
              <Button variant={variant} fullWidth>
                {c.icon}
                {c.label}
              </Button>
            }
            title={c.title}
            description={hasDp && c.dpNote ? `${c.description} ${c.dpNote}` : c.description}
            icon={c.icon}
            confirmLabel={c.confirm}
            loadingLabel={c.loading}
            confirmVariant={c.variant}
            note={c.note}
            {...(a === "cancel"
              ? {
                  children: (
                    <fieldset className="flex flex-col">
                      <legend className="mb-1 text-body-sm font-semibold text-fg">
                        Siapa yang membatalkan? <span className="text-danger-fg">*</span>
                      </legend>
                      <Radio name="stopped-by" checked={stoppedBy === "client"} onChange={() => setStoppedBy("client")} label="Klien" description={hasDp ? "DP hangus sesuai syarat layanan." : undefined} />
                      <Radio name="stopped-by" checked={stoppedBy === "vendor"} onChange={() => setStoppedBy("vendor")} label="Pihak Digivit" description={hasDp ? "DP perlu ditinjau admin." : undefined} />
                    </fieldset>
                  ),
                }
              : {})}
            onSubmit={(note) => orderAction({ orderId, action: a, note, stoppedBy: a === "cancel" ? (stoppedBy ?? undefined) : undefined })}
            onOpenChange={a === "cancel" ? (o) => !o && setStoppedBy(null) : undefined}
            onSuccess={(res) => {
              if (a === "approve" && res.data?.eventId) {
                notify.info("Acara siap diisi undangan.", { action: { label: "Buka acara", onClick: () => router.push(`/admin/acara/${res.data!.eventId}`) } });
              }
            }}
          />
        );
      })}
      {eventId ? (
        <Button asChild variant={sorted.length ? "tertiary" : "secondary"} fullWidth>
          <Link href={`/admin/acara/${eventId}`}>Buka Acara</Link>
        </Button>
      ) : null}
    </div>
  );
}

export function OrderNotes({ orderId, initial }: { orderId: string; initial: string }) {
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await saveOrderNotes(orderId, value);
        setBusy(false);
        if (res.ok) notify.success(res.message);
        else notify.error(res.message);
      }}
    >
      <Field label="Catatan internal" helper="Hanya terlihat oleh admin.">
        <Textarea value={value} onChange={(e) => setValue(e.target.value)} maxLength={2000} placeholder="Contoh: klien minta dihubungi setelah jam 17.00." />
      </Field>
      <Button type="submit" variant="secondary" loading={busy} loadingText="Menyimpan…" disabled={value === initial} className="self-start">
        Simpan Catatan
      </Button>
    </form>
  );
}
