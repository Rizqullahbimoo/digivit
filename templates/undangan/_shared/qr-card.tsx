"use client";

import { Download, Maximize2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { invBtnOutline, invBtnPrimary } from "./ui";
import type { InvitationView } from "./view";

type Qr = NonNullable<InvitationView["qr"]>;

/**
 * QR pribadi (9.7): tampil jelas di latar putih, tombol simpan gambar & layar penuh,
 * instruksi untuk ditunjukkan ke usher. QR pratinjau diberi label CONTOH.
 */
export function QrCard({ qr, guestName, className }: { qr: Qr; guestName: string | null; className?: string }) {
  const [full, setFull] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!full) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [full]);

  const code = (size: string) => (
    <div className="relative">
      {/* SVG QR dibuat server dari kode acak tamu (bukan masukan pengguna). */}
      <div className={cn("bg-white p-3 [&_svg]:block [&_svg]:size-full", size)} dangerouslySetInnerHTML={{ __html: qr.svg }} />
      {qr.demo ? (
        <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 rotate-[-12deg] bg-white/90 py-1 text-center text-[0.875rem] font-bold tracking-[0.3em] text-navy-900">CONTOH</span>
      ) : null}
    </div>
  );

  return (
    <div className={cn("flex flex-col items-center gap-4", className)}>
      <div className="rounded-(--inv-radius) border border-(--inv-primary)/20 bg-white p-2 shadow-card">{code("size-52")}</div>
      <p className="max-w-xs text-center text-[0.9375rem]">Tunjukkan QR ini kepada petugas penerima tamu saat tiba. Simpan gambarnya agar bisa dibuka tanpa internet.</p>
      <div className="flex flex-wrap justify-center gap-2">
        {qr.pngUrl ? (
          <a href={`${qr.pngUrl}?download=1`} download className={invBtnPrimary}>
            <Download aria-hidden /> Simpan Gambar QR
          </a>
        ) : (
          <button type="button" className={invBtnPrimary} disabled>
            <Download aria-hidden /> Simpan Gambar QR
          </button>
        )}
        <button ref={openerRef} type="button" className={invBtnOutline} onClick={() => setFull(true)}>
          <Maximize2 aria-hidden /> Layar Penuh
        </button>
      </div>
      {full ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="QR layar penuh"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-white p-6 text-navy-900"
          onClick={(e) => e.target === e.currentTarget && setFull(false)}
        >
          {guestName ? <p className="text-center text-[1.25rem] font-semibold">{guestName}</p> : null}
          {code("size-[min(80vw,420px)]")}
          <p className="text-center text-body-sm">Naikkan kecerahan layar agar mudah dipindai.</p>
          <button
            ref={closeRef}
            type="button"
            className="btn-raised inline-flex min-h-11 items-center gap-2 rounded-button border border-navy-900 px-5 font-semibold"
            onClick={() => {
              setFull(false);
              openerRef.current?.focus();
            }}
          >
            <X aria-hidden className="size-[18px]" /> Tutup
          </button>
        </div>
      ) : null}
    </div>
  );
}
