"use client";

import { Ban, HandCoins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { resolveDp } from "@/lib/actions/admin";
import { formatRupiah } from "@/lib/format";
import { ActionDialog } from "./action-dialog";

/**
 * Tinjauan DP untuk pesanan yang ditolak/dibatalkan pihak Digivit (keputusan founder 2026-12-03):
 * dikembalikan penuh bila bukan kesalahan klien; hangus hanya dengan alasan tertulis.
 */
export function DpReview({ orderId, amount }: { orderId: string; amount: number }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <ActionDialog
        trigger={
          <Button>
            <HandCoins />
            Kembalikan DP Penuh
          </Button>
        }
        title="Kembalikan DP penuh?"
        description={`DP ${formatRupiah(amount)} dicatat dikembalikan ke klien. Transfer dana dilakukan manual di luar sistem; tuliskan referensinya bila sudah.`}
        icon={<HandCoins />}
        confirmLabel="Catat Pengembalian"
        loadingLabel="Menyimpan…"
        confirmVariant="primary"
        note={{ label: "Catatan pengembalian", required: false, placeholder: "Contoh: Transfer BCA 3 Des, ref. 123456." }}
        onSubmit={(note) => resolveDp({ orderId, decision: "refund", note })}
      />
      <ActionDialog
        trigger={
          <Button variant="secondary">
            <Ban />
            DP Hangus
          </Button>
        }
        title="Nyatakan DP hangus?"
        description="Hanya bila pesanan dihentikan karena kesalahan atau pembatalan dari pihak klien. Alasan tercatat di log."
        icon={<Ban />}
        confirmLabel="Nyatakan Hangus"
        loadingLabel="Menyimpan…"
        confirmVariant="danger"
        note={{ label: "Alasan DP hangus", required: true, placeholder: "Contoh: Klien tidak melengkapi data setelah 3 kali diminta revisi." }}
        onSubmit={(note) => resolveDp({ orderId, decision: "forfeit", note })}
      />
    </div>
  );
}
