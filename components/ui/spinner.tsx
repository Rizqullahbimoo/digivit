import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/** Spinner kecil. Beri `label` bila berdiri sendiri (tanpa teks di sebelahnya). */
export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <>
      <LoaderCircle aria-hidden className={cn("size-4 shrink-0 animate-spin", className)} strokeWidth={2} />
      {label ? <span className="sr-only">{label}</span> : null}
    </>
  );
}
