import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Card dasar (prompt desain 4.3): putih, border gray-200, radius 14/20px, shadow minimal. */
export function Card({
  className,
  size = "md",
  interactive = false,
  ...props
}: ComponentProps<"div"> & { size?: "md" | "lg"; interactive?: boolean }) {
  return (
    <div
      className={cn(
        "border border-border bg-surface shadow-card",
        size === "lg" ? "rounded-card-lg" : "rounded-card",
        interactive &&
          "transition-[box-shadow,border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-floating",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1 p-5 pb-0 md:p-6 md:pb-0", className)} {...props} />;
}

export function CardTitle({ className, ...props }: ComponentProps<"h3">) {
  return <h3 className={cn("text-h4 text-fg", className)} {...props} />;
}

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("text-body-sm text-fg-muted", className)} {...props} />;
}

export function CardContent({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("p-5 md:p-6", className)} {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-wrap items-center gap-3 border-t border-border px-5 py-4 md:px-6", className)}
      {...props}
    />
  );
}

/**
 * Kartu ringkasan dengan hierarki label → nilai → teks pendukung,
 * ikon dan aksi opsional.
 */
export function StatCard({
  label,
  value,
  supporting,
  icon,
  action,
  className,
}: {
  label: string;
  value: ReactNode;
  supporting?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("flex flex-col gap-4 p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-body-sm font-medium text-fg-muted">{label}</p>
        {icon ? (
          <span
            aria-hidden
            className="flex size-10 shrink-0 items-center justify-center rounded-input bg-gray-100 text-navy-900 [&_svg]:size-5"
          >
            {icon}
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-h3 font-semibold tabular-nums text-fg">{value}</p>
        {supporting ? <p className="text-body-sm text-fg-muted">{supporting}</p> : null}
      </div>
      {action ? <div className="-mb-1 mt-auto">{action}</div> : null}
    </Card>
  );
}
