"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { notify } from "@/components/ui/toast";
import { simulateGatewayPayment } from "@/lib/actions/client";

export function GatewaySimulator({ gatewayOrderId, orderId }: { gatewayOrderId: string; orderId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"settlement" | "expire" | null>(null);
  async function run(outcome: "settlement" | "expire") {
    setBusy(outcome);
    const r = await simulateGatewayPayment({ gatewayOrderId, outcome });
    if (!r.ok) {
      setBusy(null);
      return notify.error(r.message);
    }
    if (outcome === "settlement") notify.success("Pembayaran berhasil. Status diperbarui lewat notifikasi gateway.");
    else notify.info("Transaksi dibatalkan. Anda bisa mencoba bayar lagi.");
    router.replace(outcome === "settlement" ? `/klien/pesanan/${orderId}` : `/klien/pesanan/${orderId}/bayar`);
    router.refresh();
  }
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Button size="lg" className="sm:flex-1" loading={busy === "settlement"} disabled={busy !== null} loadingText="Memproses…" onClick={() => run("settlement")}>
        <CheckCircle2 aria-hidden />
        Simulasikan Bayar Berhasil
      </Button>
      <Button size="lg" variant="secondary" className="sm:flex-1" loading={busy === "expire"} disabled={busy !== null} loadingText="Membatalkan…" onClick={() => run("expire")}>
        <XCircle aria-hidden />
        Batalkan Transaksi
      </Button>
    </div>
  );
}
