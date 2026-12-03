import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Judul halaman admin: kembali (opsional), judul, deskripsi, aksi utama. */
export function PageHeader({
  title,
  description,
  actions,
  back,
  eyebrow,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
  eyebrow?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4 md:flex-row md:items-end md:justify-between", className)}>
      <div className="flex min-w-0 flex-col gap-1.5">
        {back ? (
          <Link
            href={back.href}
            className="focus-ring -ml-2 inline-flex min-h-11 w-fit items-center gap-1 rounded-button px-2 text-body-sm font-medium text-fg-muted hover:text-navy-900"
          >
            <ChevronLeft aria-hidden className="size-4" />
            {back.label}
          </Link>
        ) : null}
        {eyebrow ? <div className="flex flex-wrap items-center gap-2">{eyebrow}</div> : null}
        <h1 className="text-h2 text-fg [overflow-wrap:anywhere]">{title}</h1>
        {description ? <p className="max-w-3xl text-body-sm text-fg-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2 md:shrink-0">{actions}</div> : null}
    </div>
  );
}

/** Pembungkus konten halaman admin. */
export function AdminPage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8", className)}>{children}</div>;
}

/** Baris label–nilai untuk panel detail. */
export function DetailList({ items, className }: { items: { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("grid gap-x-6 gap-y-4 sm:grid-cols-2", className)}>
      {items.map((it) => (
        <div key={it.label} className="flex min-w-0 flex-col gap-0.5">
          <dt className="text-caption font-medium text-fg-muted">{it.label}</dt>
          <dd className="text-body-sm text-fg [overflow-wrap:anywhere]">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DemoTag({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-pill border border-gold-500/50 bg-gold-200/40 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-gold-700", className)}>
      DEMO
    </span>
  );
}
