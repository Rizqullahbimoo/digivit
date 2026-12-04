"use client";

import { Ban } from "lucide-react";
import { useState } from "react";
import { ActionDialog } from "@/components/admin/action-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/field";
import { cancelClientOrder } from "@/lib/actions/client";
import { formatRupiah } from "@/lib/format";

/** Klien membatalkan pesanan (PRD 4.3: hanya saat Diproses). DP hangus sesuai syarat. */
export function CancelOrder({ orderId, dpAmount }: { orderId: string; dpAmount: number }) {
  const [confirmed, setConfirmed] = useState(false);
  return (
    <ActionDialog
      trigger={
        <Button variant="tertiary" className="text-danger-fg">
          <Ban aria-hidden />
          Batalkan Pesanan
        </Button>
      }
      icon={<Ban />}
      title="Batalkan pesanan ini?"
      description={`Undangan berhenti disiapkan dan DP ${formatRupiah(dpAmount)} tidak dikembalikan, sesuai syarat yang Anda setujui saat memesan.`}
      confirmLabel="Ya, Batalkan Pesanan"
      loadingLabel="Membatalkan…"
      confirmVariant="danger"
      note={{ label: "Alasan pembatalan", required: true, placeholder: "Contoh: acara ditunda tanpa tanggal pasti." }}
      onSubmit={(reason) => cancelClientOrder({ orderId, reason, confirmed })}
    >
      <Checkbox checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} label="Saya mengerti DP tidak dikembalikan." />
    </ActionDialog>
  );
}
