import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ClientPage({ children, className, narrow = false }: { children: ReactNode; className?: string; narrow?: boolean }) {
  return <div className={cn("mx-auto flex w-full flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10", narrow ? "max-w-3xl" : "max-w-6xl", className)}>{children}</div>;
}

export function ClientHeader({ title, description, back, eyebrow, actions }: { title: ReactNode; description?: ReactNode; back?: { href: string; label: string }; eyebrow?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex min-w-0 flex-col gap-1.5">
        {back ? (
          <Link href={back.href} className="focus-ring -ml-2 inline-flex min-h-11 w-fit items-center gap-1 rounded-button px-2 text-body-sm font-medium text-fg-muted hover:text-navy-900">
            <ChevronLeft aria-hidden className="size-4" />
            {back.label}
          </Link>
        ) : null}
        {eyebrow ? <div className="flex flex-wrap items-center gap-2">{eyebrow}</div> : null}
        <h1 className="text-h2 text-fg [overflow-wrap:anywhere]">{title}</h1>
        {description ? <p className="max-w-2xl text-body-sm text-fg-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2 md:shrink-0">{actions}</div> : null}
    </div>
  );
}
