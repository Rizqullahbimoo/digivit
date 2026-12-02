"use client";

import { CircleAlert } from "lucide-react";
import { createContext, useContext, useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Field = label di atas + kontrol + helper text / pesan error di bawah (prompt desain 4.2).
 * Menghubungkan id, aria-describedby, aria-invalid, dan required secara otomatis
 * ke <Input> / <Textarea> di dalamnya.
 */
type FieldCtx = {
  id: string;
  describedBy?: string;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
};

const FieldContext = createContext<FieldCtx | null>(null);
export const useField = () => useContext(FieldContext);

export type FieldProps = {
  label: string;
  helper?: ReactNode;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  /** Teks kecil di kanan label, mis. "Opsional" atau penghitung karakter. */
  hint?: ReactNode;
  id?: string;
  className?: string;
  children: ReactNode;
};

export function Field({ label, helper, error, required = false, disabled = false, hint, id, className, children }: FieldProps) {
  const autoId = useId();
  const fieldId = id ?? `field-${autoId}`;
  const helperId = helper ? `${fieldId}-helper` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [errorId, helperId].filter(Boolean).join(" ") || undefined;

  return (
    <FieldContext.Provider value={{ id: fieldId, describedBy, invalid: Boolean(error), required, disabled }}>
      <div className={cn("flex flex-col gap-1.5", className)}>
        <div className="flex items-baseline justify-between gap-3">
          <label
            htmlFor={fieldId}
            className={cn("text-body-sm font-semibold text-fg", disabled && "text-fg-muted")}
          >
            {label}
            {required ? (
              <>
                <span aria-hidden className="ml-0.5 text-danger-fg">
                  *
                </span>
                <span className="sr-only"> (wajib diisi)</span>
              </>
            ) : null}
          </label>
          {hint ? <span className="text-caption text-fg-muted">{hint}</span> : null}
        </div>
        {children}
        {error ? (
          <p id={errorId} className="flex items-start gap-1.5 text-body-sm text-danger-fg" role="alert">
            <CircleAlert aria-hidden className="mt-[3px] size-4 shrink-0" />
            {error}
          </p>
        ) : null}
        {helper ? (
          <p id={helperId} className="text-body-sm text-fg-muted">
            {helper}
          </p>
        ) : null}
      </div>
    </FieldContext.Provider>
  );
}

const controlBase = [
  "w-full rounded-input border bg-white text-body text-fg placeholder:text-fg-placeholder",
  "transition-[border-color,box-shadow] duration-[120ms] ease-out",
  "border-border-strong hover:border-navy-700",
  "focus:outline-none focus-visible:outline-none focus:border-navy-800 focus:ring-[3px] focus:ring-navy-800/20",
  "aria-invalid:border-danger aria-invalid:hover:border-danger aria-invalid:focus:ring-danger/20",
  "disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-50 disabled:text-fg-muted",
  "read-only:border-gray-200 read-only:bg-gray-50 read-only:focus:ring-0",
].join(" ");

function useControlProps<T extends { id?: string; disabled?: boolean; required?: boolean }>(props: T) {
  const field = useField();
  return {
    ...props,
    id: props.id ?? field?.id,
    disabled: props.disabled ?? field?.disabled,
    required: props.required ?? field?.required,
    "aria-invalid": field?.invalid || undefined,
    "aria-describedby": field?.describedBy,
  };
}

export type InputProps = ComponentProps<"input"> & {
  /** Ikon/teks di kiri, mis. <Search /> atau "Rp". */
  leading?: ReactNode;
  trailing?: ReactNode;
};

export function Input({ className, leading, trailing, ...rest }: InputProps) {
  const props = useControlProps(rest);
  if (!leading && !trailing) {
    return <input className={cn(controlBase, "h-11 px-3.5", className)} {...props} />;
  }
  return (
    <div className="relative">
      {leading ? (
        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-fg-muted [&_svg]:size-[18px]">
          {leading}
        </span>
      ) : null}
      <input
        className={cn(controlBase, "h-11 px-3.5", leading && "pl-10", trailing && "pr-10", className)}
        {...props}
      />
      {trailing ? (
        <span className="absolute inset-y-0 right-3.5 flex items-center text-fg-muted [&_svg]:size-[18px]">
          {trailing}
        </span>
      ) : null}
    </div>
  );
}

export function Textarea({ className, rows = 4, ...rest }: ComponentProps<"textarea">) {
  const props = useControlProps(rest);
  return <textarea rows={rows} className={cn(controlBase, "min-h-24 px-3.5 py-2.5", className)} {...props} />;
}
