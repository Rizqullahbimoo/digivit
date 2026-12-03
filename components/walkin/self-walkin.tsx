"use client";

import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { WalkinForm } from "@/components/usher/walkin-form";
import { submitSelfWalkin } from "@/lib/actions/walkin";
import { formatDate, formatTime, type EventTimezone } from "@/lib/format";
import { randomId } from "@/lib/usher/local-store";

/** Lama halaman terima kasih di mode kiosk sebelum form kosong kembali (desain 11). */
const KIOSK_RESET_SECONDS = 10;

export function SelfWalkin({
  token,
  kiosk,
  photoRequired,
  event,
}: {
  token: string;
  kiosk: boolean;
  photoRequired: boolean;
  event: { name: string; startsAt: string; timezone: EventTimezone };
}) {
  const [done, setDone] = useState<{ name: string; at: string } | null>(null);
  const [formKey, setFormKey] = useState(0);

  if (done) {
    return (
      <ThankYou
        name={done.name}
        at={done.at}
        event={event}
        kiosk={kiosk}
        onReset={() => {
          // Kiosk: jangan tampilkan data tamu sebelumnya ke pengunjung berikutnya.
          setDone(null);
          setFormKey((k) => k + 1);
        }}
      />
    );
  }

  return (
    <div className="rounded-card-lg bg-surface p-6 shadow-card">
      <h2 className="text-h4 text-fg">Isi Buku Tamu</h2>
      <p className="mt-1 mb-6 text-body-sm text-fg-muted">Untuk tamu yang belum menerima undangan. Jam kedatangan dicatat otomatis.</p>
      <WalkinForm
        key={formKey}
        mode="self"
        honeypot
        photoRequired={photoRequired}
        submitLabel="Kirim"
        onSubmit={async (data, { website }) => {
          if (!navigator.onLine) return { ok: false, message: "Tidak ada koneksi internet. Coba lagi atau lapor ke meja tamu." };
          try {
            const r = await submitSelfWalkin({ token, ref: randomId(), data, website, kiosk });
            if (!r.ok) return r;
            setDone({ name: r.name, at: r.at });
            return { ok: true };
          } catch {
            return { ok: false, message: "Gagal mengirim. Periksa koneksi lalu coba lagi." };
          }
        }}
      />
    </div>
  );
}

/** Halaman terima kasih (desain 11, PRD F-FRM-06). */
function ThankYou({ name, at, event, kiosk, onReset }: { name: string; at: string; event: { name: string; startsAt: string; timezone: EventTimezone }; kiosk: boolean; onReset: () => void }) {
  const [left, setLeft] = useState(KIOSK_RESET_SECONDS);
  useEffect(() => {
    if (!kiosk) return;
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [kiosk]);
  useEffect(() => {
    if (kiosk && left <= 0) onReset();
  }, [kiosk, left, onReset]);

  return (
    <section aria-labelledby="ty-title" className="flex flex-col items-center gap-5 rounded-card-lg bg-surface px-6 py-10 text-center shadow-card animate-editorial-in">
      <CheckCircle2 aria-hidden className="size-16 text-success animate-scale-in" />
      <div className="flex flex-col gap-2">
        <h2 id="ty-title" className="font-display text-h2 text-navy-900">
          Terima Kasih Telah Hadir
        </h2>
        <p className="text-body-lg text-fg-body">Selamat menikmati acara kami.</p>
      </div>
      <dl className="grid w-full max-w-xs grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-border pt-5 text-left text-body">
        <dt className="text-fg-muted">Nama</dt>
        <dd className="font-semibold text-fg">{name}</dd>
        <dt className="text-fg-muted">Acara</dt>
        <dd className="font-semibold text-fg">{event.name}</dd>
        <dt className="text-fg-muted">Tanggal</dt>
        <dd className="font-semibold text-fg">{formatDate(new Date(event.startsAt), event.timezone)}</dd>
        <dt className="text-fg-muted">Jam datang</dt>
        <dd className="font-semibold text-fg">
          {formatTime(new Date(at), event.timezone)}
        </dd>
      </dl>
      {kiosk ? (
        <Button variant="secondary" onClick={onReset}>
          Tamu Berikutnya ({Math.max(0, left)})
        </Button>
      ) : null}
    </section>
  );
}
