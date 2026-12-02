"use client";

import { CircleCheck, Info, Send, Trash2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Banner } from "@/components/ui/state";
import { notify } from "@/components/ui/toast";
import { Code, Section, Specimen, Sub } from "./section";

const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

function DialogIcon({ tone, children }: { tone: "navy" | "danger" | "success"; children: React.ReactNode }) {
  const cls =
    tone === "danger" ? "bg-danger-bg text-danger-fg" : tone === "success" ? "bg-success-bg text-success-fg" : "bg-gray-100 text-navy-900";
  return <span aria-hidden className={`flex size-12 items-center justify-center rounded-full [&_svg]:size-6 ${cls}`}>{children}</span>;
}

export function FeedbackSection() {
  return (
    <Section
      id="dialog"
      eyebrow="10 · Komponen"
      title="Modal, dialog & toast"
      description={
        <>
          Modal hanya untuk konfirmasi penting (hapus, persetujuan undangan, broadcast, verifikasi pembayaran,
          pembatalan check-in). Fokus terkunci di dalam modal, Esc menutup, fokus kembali ke pemicu. Di mobile tampil
          sebagai panel bawah. Komponen: <Code>components/ui/dialog.tsx</Code>, <Code>components/ui/toast.tsx</Code>.
        </>
      }
    >
      <Sub title="Dialog konfirmasi" description="Semua aksi di bawah hanya simulasi (DEMO), tidak ada data yang diubah.">
        <Specimen className="flex flex-wrap gap-3">
          <ConfirmDialog
            trigger={<Button>Setujui Pratinjau</Button>}
            icon={
              <DialogIcon tone="success">
                <CircleCheck />
              </DialogIcon>
            }
            title="Setujui pratinjau undangan?"
            description="Setelah disetujui, undangan siap masuk proses pengiriman oleh tim Digivit. Waktu persetujuan akan dicatat."
            confirmLabel="Ya, Setujui"
            loadingLabel="Menyimpan persetujuan…"
            onConfirm={async () => {
              await wait(1200);
              notify.success("Pratinjau undangan disetujui. Tim Digivit akan menyiapkan pengiriman.");
            }}
          />
          <ConfirmDialog
            trigger={
              <Button variant="secondary">
                <Send />
                Kirim Undangan
              </Button>
            }
            icon={
              <DialogIcon tone="navy">
                <Send />
              </DialogIcon>
            }
            title="Kirim undangan ke 300 tamu?"
            description="Sistem akan mengirim undangan lewat WhatsApp secara bertahap. Status per tamu diperbarui setelah ada konfirmasi dari penyedia."
            confirmLabel="Kirim Sekarang"
            loadingLabel="Menjadwalkan…"
            onConfirm={async () => {
              await wait(1200);
              notify.info("Broadcast dijadwalkan. Status kirim akan diperbarui otomatis.", {
                description: "Simulasi — tidak ada pesan yang dikirim (DEMO).",
              });
            }}
          />
          <ConfirmDialog
            trigger={
              <Button variant="danger">
                <Trash2 />
                Hapus Tamu
              </Button>
            }
            icon={
              <DialogIcon tone="danger">
                <Trash2 />
              </DialogIcon>
            }
            title="Hapus tamu ini?"
            description="Data tamu, link undangan pribadi, dan QR-nya tidak bisa digunakan lagi. Tindakan ini dicatat di riwayat."
            confirmLabel="Hapus Tamu"
            confirmVariant="danger"
            loadingLabel="Menghapus…"
            onConfirm={async () => {
              await wait(1000);
              notify.success("Tamu berhasil dihapus dari daftar.");
            }}
          />
        </Specimen>
      </Sub>

      <Sub
        title="Toast"
        description="Sukses 3 detik, info 4 detik, peringatan 5 detik, error tetap tampil sampai ditutup. Pesan selalu spesifik."
      >
        <Specimen className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => notify.success("Pembayaran DP berhasil diverifikasi.")}>
            Toast sukses
          </Button>
          <Button variant="secondary" onClick={() => notify.info("Undangan Anda siap ditinjau.")}>
            Toast info
          </Button>
          <Button
            variant="secondary"
            onClick={() => notify.warning("Pelunasan jatuh tempo besok (H-1).", { description: "Contoh pengingat — DEMO." })}
          >
            Toast peringatan
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              notify.error("Gagal mengunggah daftar tamu.", {
                description: "Format file belum sesuai. Gunakan template Excel yang disediakan.",
              })
            }
          >
            Toast error
          </Button>
        </Specimen>
      </Sub>

      <Sub title="Banner (pesan inline)">
        <div className="grid gap-3 md:grid-cols-2">
          <Banner tone="info" icon={<Info />} title="Pesanan Anda sedang kami verifikasi.">
            Kami akan mengabari Anda lewat WhatsApp setelah selesai.
          </Banner>
          <Banner tone="success" icon={<CircleCheck />} title="Pratinjau disetujui.">
            Undangan siap masuk proses pengiriman.
          </Banner>
          <Banner tone="warning" icon={<TriangleAlert />} title="DP tidak dikembalikan bila Anda membatalkan.">
            Syarat ini perlu Anda setujui sebelum membayar.
          </Banner>
          <Banner tone="danger" icon={<TriangleAlert />} title="Bukti pembayaran ditolak.">
            Nominal tidak sesuai tagihan. Silakan unggah ulang bukti yang benar.
          </Banner>
        </div>
      </Sub>
    </Section>
  );
}
