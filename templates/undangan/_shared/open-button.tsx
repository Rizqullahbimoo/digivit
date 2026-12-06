"use client";

import { MailOpen } from "lucide-react";
import { LABEL } from "./ui";

/** Tombol "Buka Undangan" (9.7): menggulir halus ke isi undangan. Tidak memutar musik. */
export function OpenButton({ className, label = LABEL.open }: { className: string; label?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={(e) => {
        const root = e.currentTarget.closest(".inv-root");
        const target = root?.querySelector<HTMLElement>("#isi-undangan");
        target?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
        target?.focus({ preventScroll: true });
      }}
    >
      <MailOpen aria-hidden />
      {label}
    </button>
  );
}
