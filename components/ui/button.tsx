import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";

/**
 * Tombol Digivit (prompt desain 4.1).
 * Varian: primary, secondary, tertiary, accent, danger.
 * Semua varian tampil timbul (shadow-button): naik sedikit saat hover, turun saat ditekan.
 * Ukuran: sm 36px, md 44px, lg 52px. Ukuran sm tetap punya area sentuh 44px
 * lewat pseudo-element, sehingga aman di layar sentuh.
 */
export const buttonVariants = cva(
  [
    "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-button text-button",
    "btn-raised ease-out focus-ring",
    "disabled:pointer-events-none aria-disabled:pointer-events-none",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-navy-900 text-white hover:bg-navy-800 active:bg-navy-700 disabled:bg-gray-200 disabled:text-gray-500 aria-disabled:bg-gray-200 aria-disabled:text-gray-500",
        secondary:
          "border border-navy-900 bg-white text-navy-900 hover:bg-gray-50 active:bg-gray-100 disabled:border-gray-300 disabled:text-gray-500 aria-disabled:border-gray-300 aria-disabled:text-gray-500",
        tertiary:
          "border border-gray-200 bg-gray-50 text-navy-900 hover:bg-gray-100 active:bg-gray-200 disabled:text-gray-500 aria-disabled:text-gray-500",
        accent:
          "bg-gold-500 text-navy-900 hover:bg-gold-600 active:bg-gold-600 disabled:bg-gray-200 disabled:text-gray-500 aria-disabled:bg-gray-200 aria-disabled:text-gray-500",
        danger:
          "bg-danger text-white hover:bg-danger-fg active:bg-danger-strong disabled:bg-gray-200 disabled:text-gray-500 aria-disabled:bg-gray-200 aria-disabled:text-gray-500",
      },
      size: {
        sm: "h-9 px-3 [&_svg]:size-4 after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']",
        md: "h-11 px-4 [&_svg]:size-[18px]",
        lg: "h-13 px-6 [&_svg]:size-5",
        icon: "size-11 [&_svg]:size-5",
      },
      fullWidth: { true: "w-full" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Render sebagai elemen anak (mis. <Link>) dengan gaya tombol. */
    asChild?: boolean;
    /** Menampilkan spinner, menonaktifkan tombol, dan mengumumkan status ke pembaca layar. */
    loading?: boolean;
    /** Label saat loading, mis. "Menyimpan…". Default: label tombol. */
    loadingText?: string;
  };

export function Button({
  className,
  variant,
  size,
  fullWidth,
  asChild = false,
  loading = false,
  loadingText,
  disabled,
  children,
  type,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size, fullWidth }), className);

  if (asChild) {
    return (
      <Slot.Root className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      type={type ?? "button"}
      className={cn(classes, loading && "cursor-progress")}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          <Spinner />
          <span>{loadingText ?? children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
