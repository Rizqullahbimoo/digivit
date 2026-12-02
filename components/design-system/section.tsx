import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Section({
  id,
  eyebrow,
  title,
  description,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-28 border-t border-border py-12 md:py-16">
      <div className="mb-8 flex max-w-2xl flex-col gap-2">
        <p className="text-caption font-semibold uppercase tracking-[0.14em] text-gold-700">{eyebrow}</p>
        <h2 id={`${id}-title`} className="text-h2 text-fg">
          {title}
        </h2>
        {description ? <p className="text-body text-fg-muted">{description}</p> : null}
      </div>
      <div className="flex flex-col gap-10">{children}</div>
    </section>
  );
}

export function Sub({ title, description, children, className }: { title: string; description?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="text-h4 text-fg">{title}</h3>
        {description ? <p className="text-body-sm text-fg-muted">{description}</p> : null}
      </div>
      {children}
    </div>
  );
}

/** Bingkai contoh komponen. */
export function Specimen({ children, className, dark = false }: { children: ReactNode; className?: string; dark?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-card border p-5 md:p-6",
        dark ? "border-navy-800 bg-navy-900" : "border-border bg-surface",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Code({ children }: { children: ReactNode }) {
  return (
    <code className="rounded-[6px] bg-gray-100 px-1.5 py-0.5 font-mono text-[0.8125rem] text-navy-900">{children}</code>
  );
}
