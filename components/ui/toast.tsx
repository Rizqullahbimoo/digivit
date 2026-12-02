"use client";

import { CircleCheck, CircleX, Info, TriangleAlert } from "lucide-react";
import { Toaster as Sonner, toast as sonner } from "sonner";

/**
 * Toast (prompt desain 4.7). Durasi: sukses 3 dtk, info 4 dtk, peringatan 5 dtk,
 * error tetap tampil sampai ditutup. Pesan harus spesifik
 * ("Pembayaran DP berhasil diverifikasi."), bukan "Berhasil!".
 */
export function Toaster() {
  return (
    <Sonner
      position="top-center"
      closeButton
      visibleToasts={4}
      icons={{
        success: <CircleCheck className="size-5 text-success" aria-hidden />,
        error: <CircleX className="size-5 text-danger" aria-hidden />,
        warning: <TriangleAlert className="size-5 text-warning" aria-hidden />,
        info: <Info className="size-5 text-info" aria-hidden />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "group relative flex w-full items-start gap-3 rounded-card border border-border bg-surface p-4 pr-11 font-sans shadow-floating sm:w-[356px]",
          title: "text-body-sm font-semibold text-fg",
          description: "text-body-sm text-fg-muted",
          icon: "mt-0.5 shrink-0",
          closeButton:
            "!absolute !right-1.5 !top-1.5 !left-auto !flex !size-9 !items-center !justify-center !rounded-input !border-0 !bg-transparent text-fg-muted hover:!bg-gray-100 focus-visible:outline-2 focus-visible:outline-ring [&_svg]:!size-4",
          actionButton:
            "!h-9 !rounded-button !bg-navy-900 !px-3 !text-button !text-white hover:!bg-navy-800",
          success: "border-l-4 border-l-success",
          error: "border-l-4 border-l-danger",
          warning: "border-l-4 border-l-warning",
          info: "border-l-4 border-l-info",
        },
      }}
    />
  );
}

type Opts = { description?: string; action?: { label: string; onClick: () => void } };

export const notify = {
  success: (message: string, opts?: Opts) => sonner.success(message, { duration: 3000, ...opts }),
  info: (message: string, opts?: Opts) => sonner.info(message, { duration: 4000, ...opts }),
  warning: (message: string, opts?: Opts) => sonner.warning(message, { duration: 5000, ...opts }),
  /** Error tetap tampil sampai ditutup pengguna. */
  error: (message: string, opts?: Opts) => sonner.error(message, { duration: Infinity, ...opts }),
};
