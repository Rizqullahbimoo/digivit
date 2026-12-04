"use client";

import { CheckCircle2, CreditCard, Hourglass, ImageUp, QrCode, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/field";
import { Banner } from "@/components/ui/state";
import { notify } from "@/components/ui/toast";
import { payWithGateway, uploadPaymentProof } from "@/lib/actions/client";
import { compressImage } from "@/lib/usher/compress-image";
import { cn } from "@/lib/utils";

type Bill = { id: string; type: "dp" | "settlement"; amount: number; amountLabel: string; status: string; rejectionReason: string | null; dueLabel: string };

/**
 * Pilihan metode bayar (desain 7.4): payment gateway (Midtrans di Tahap 6, kini SIMULASI DEMO)
 * atau QRIS statis + unggah bukti. Status tidak pernah diubah dari browser: gateway → webhook,
 * QRIS → verifikasi admin.
 */
export function PaymentPanel({ bill, qrisDataUrl, merchant, needsTerms, gatewayLabel }: { bill: Bill; qrisDataUrl: string; merchant: string; needsTerms: boolean; gatewayLabel: string }) {
  const router = useRouter();
  const [method, setMethod] = useState<"gateway" | "qris">("gateway");
  const [agreed, setAgreed] = useState(!needsTerms);
  const [busy, setBusy] = useState(false);
  const [proof, setProof] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (bill.status === "awaiting_verification") {
    return (
      <Banner tone="info" icon={<Hourglass />} title="Bukti bayar sedang diverifikasi">
        Admin Digivit memeriksa pembayaran {bill.type === "dp" ? "DP" : "pelunasan"} Anda ({bill.amountLabel}). Status diperbarui di halaman pesanan setelah diverifikasi.
      </Banner>
    );
  }
  if (bill.status === "paid") {
    return (
      <Banner tone="success" icon={<CheckCircle2 />} title="Pembayaran diterima">
        Terima kasih. Tagihan ini sudah lunas.
      </Banner>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {bill.status === "rejected" ? (
        <Banner tone="danger" title="Bukti bayar sebelumnya ditolak">
          {bill.rejectionReason ?? "Silakan bayar ulang atau unggah bukti yang benar."}
        </Banner>
      ) : null}

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-body-sm font-semibold text-fg">Metode pembayaran</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <MethodOption checked={method === "gateway"} onSelect={() => setMethod("gateway")} icon={<CreditCard />} title="Payment gateway" desc={`${gatewayLabel}. Terverifikasi otomatis.`} />
          <MethodOption checked={method === "qris"} onSelect={() => setMethod("qris")} icon={<QrCode />} title="QRIS statis" desc="Scan QR, lalu unggah bukti bayar. Diverifikasi admin." />
        </div>
      </fieldset>

      {needsTerms ? (
        <div className="rounded-card border border-warning/30 bg-warning-bg p-4">
          <Checkbox
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            label="Saya memahami DP tidak dikembalikan apabila saya membatalkan pesanan."
            description="Syarat ini juga telah Anda setujui saat mengirim form pemesanan."
          />
        </div>
      ) : null}

      {method === "gateway" ? (
        <Button
          size="lg"
          fullWidth
          disabled={!agreed}
          loading={busy}
          loadingText="Membuka halaman pembayaran…"
          onClick={async () => {
            setBusy(true);
            const r = await payWithGateway(bill.id);
            if (!r.ok) {
              notify.error(r.message);
              setBusy(false);
              return;
            }
            router.push(r.data!.redirectUrl);
          }}
        >
          <ShieldCheck aria-hidden />
          Bayar {bill.amountLabel}
        </Button>
      ) : (
        <div className="grid gap-5 md:grid-cols-[auto_1fr] md:items-start">
          <figure className="mx-auto flex w-56 flex-col items-center gap-2 rounded-card border border-border bg-surface p-4 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL QR dari server */}
            <img src={qrisDataUrl} alt={`Kode QRIS ${merchant} (contoh DEMO)`} width={192} height={192} className="size-48" />
            <figcaption className="text-caption text-fg-muted">
              {merchant}
              <span className="mt-1 block font-semibold text-gold-700">DEMO — bukan QR pembayaran asli</span>
            </figcaption>
          </figure>
          <div className="flex flex-col gap-4">
            <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-body-sm text-fg">
              <li>Buka aplikasi bank atau dompet digital, pilih bayar QRIS.</li>
              <li>
                Masukkan nominal tepat <strong className="tabular-nums">{bill.amountLabel}</strong>.
              </li>
              <li>Simpan bukti transfer, lalu unggah di bawah.</li>
            </ol>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              aria-label="Pilih gambar bukti bayar"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                try {
                  setProof(await compressImage(f));
                } catch {
                  notify.error("Gambar tidak bisa dibaca. Gunakan JPG atau PNG.");
                }
              }}
            />
            {proof ? (
              // eslint-disable-next-line @next/next/no-img-element -- pratinjau lokal
              <img src={proof} alt="Pratinjau bukti bayar" className="max-h-56 w-fit rounded-card border border-border object-contain" />
            ) : null}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="secondary" onClick={() => fileRef.current?.click()}>
                <ImageUp aria-hidden />
                {proof ? "Ganti Gambar" : "Pilih Bukti Bayar"}
              </Button>
              <Button
                disabled={!proof || !agreed}
                loading={busy}
                loadingText="Mengirim…"
                onClick={async () => {
                  if (!proof) return;
                  setBusy(true);
                  const r = await uploadPaymentProof({ paymentId: bill.id, dataUrl: proof });
                  setBusy(false);
                  if (!r.ok) return notify.error(r.message);
                  notify.success(r.message);
                  router.refresh();
                }}
              >
                Kirim Bukti Bayar
              </Button>
            </div>
            <p className="text-caption text-fg-muted">Gambar JPG/PNG/WebP. Bukti disimpan privat dan hanya dilihat admin Digivit.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function MethodOption({ checked, onSelect, icon, title, desc }: { checked: boolean; onSelect: () => void; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <label className={cn("focus-within:ring-2 focus-within:ring-ring flex min-h-11 cursor-pointer gap-3 rounded-card border-2 bg-surface p-4 transition-colors", checked ? "border-navy-900" : "border-border hover:border-border-strong")}>
      <input type="radio" name="metode" checked={checked} onChange={onSelect} className="sr-only" />
      <span aria-hidden className={cn("flex size-10 shrink-0 items-center justify-center rounded-input [&_svg]:size-5", checked ? "bg-navy-900 text-white" : "bg-gray-100 text-navy-900")}>
        {icon}
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-body-sm font-semibold text-fg">{title}</span>
        <span className="text-caption text-fg-muted">{desc}</span>
      </span>
    </label>
  );
}
