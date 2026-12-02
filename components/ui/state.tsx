"use client";

import { RefreshCw, ShieldX, TriangleAlert, WifiOff } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "./button";
import { Spinner } from "./spinner";

/* ---------- Skeleton (shimmer) ---------- */

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      className={cn(
        "rounded-input bg-[linear-gradient(90deg,var(--color-gray-100)_0%,var(--color-gray-200)_50%,var(--color-gray-100)_100%)] bg-[length:200%_100%] animate-shimmer",
        className,
      )}
      {...props}
    />
  );
}

/* ---------- Inline loading ---------- */

export function InlineLoading({ label = "Memuat…", className }: { label?: string; className?: string }) {
  return (
    <p role="status" className={cn("inline-flex items-center gap-2 text-body-sm text-fg-muted", className)}>
      <Spinner />
      {label}
    </p>
  );
}

/* ---------- Full-page loading ---------- */

export function PageLoading({ label = "Menyiapkan halaman…", className }: { label?: string; className?: string }) {
  return (
    <div role="status" className={cn("flex min-h-[60dvh] flex-col items-center justify-center gap-5", className)}>
      <span className="relative flex size-16 items-center justify-center">
        <span aria-hidden className="absolute inset-0 rounded-full border-2 border-gray-200" />
        <span
          aria-hidden
          className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-gold-500 [animation-duration:900ms]"
        />
        <LogoMark title="" className="size-8" />
      </span>
      <p className="text-body-sm font-medium text-fg-muted">{label}</p>
    </div>
  );
}

/* ---------- Error states ---------- */

type ErrorKind = "error" | "offline" | "forbidden";

const ERROR_PRESET: Record<ErrorKind, { icon: ReactNode; title: string; description: string; tone: string }> = {
  error: {
    icon: <TriangleAlert />,
    title: "Data belum bisa dimuat",
    description: "Terjadi gangguan saat mengambil data. Periksa koneksi Anda lalu coba lagi.",
    tone: "bg-danger-bg text-danger-fg",
  },
  offline: {
    icon: <WifiOff />,
    title: "Anda sedang offline",
    description: "Koneksi internet terputus. Perubahan akan dikirim otomatis saat koneksi kembali.",
    tone: "bg-warning-bg text-warning-fg",
  },
  forbidden: {
    icon: <ShieldX />,
    title: "Anda tidak memiliki akses",
    description: "Halaman ini hanya untuk peran tertentu. Hubungi admin Digivit bila Anda merasa ini keliru.",
    tone: "bg-gray-100 text-gray-700",
  },
};

export function ErrorState({
  kind = "error",
  title,
  description,
  onRetry,
  retrying = false,
  action,
  className,
}: {
  kind?: ErrorKind;
  title?: string;
  description?: ReactNode;
  onRetry?: () => void;
  retrying?: boolean;
  action?: ReactNode;
  className?: string;
}) {
  const p = ERROR_PRESET[kind];
  return (
    <div role="alert" className={cn("flex flex-col items-center gap-4 px-6 py-10 text-center", className)}>
      <span aria-hidden className={cn("flex size-14 items-center justify-center rounded-full [&_svg]:size-6", p.tone)}>
        {p.icon}
      </span>
      <div className="flex max-w-sm flex-col gap-1.5">
        <h3 className="text-h4 text-fg">{title ?? p.title}</h3>
        <p className="text-body-sm text-fg-muted">{description ?? p.description}</p>
      </div>
      <div className="flex flex-col items-center gap-2 sm:flex-row">
        {onRetry ? (
          <Button variant="secondary" onClick={onRetry} loading={retrying} loadingText="Mencoba lagi…">
            <RefreshCw />
            Coba Lagi
          </Button>
        ) : null}
        {action}
      </div>
    </div>
  );
}

/* ---------- Banner (alert inline) ---------- */

const bannerTone = {
  info: "border-info/25 bg-info-bg text-info-fg",
  success: "border-success/25 bg-success-bg text-success-fg",
  warning: "border-warning/30 bg-warning-bg text-warning-fg",
  danger: "border-danger/25 bg-danger-bg text-danger-fg",
} as const;

export function Banner({
  tone = "info",
  icon,
  title,
  children,
  className,
}: {
  tone?: keyof typeof bannerTone;
  icon?: ReactNode;
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-card border p-4 text-body-sm [&_svg]:size-5 [&_svg]:shrink-0", bannerTone[tone], className)}
    >
      {icon ? <span aria-hidden className="mt-0.5">{icon}</span> : null}
      <div className="flex flex-col gap-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div>{children}</div> : null}
      </div>
    </div>
  );
}
