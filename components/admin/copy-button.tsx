"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { notify } from "@/components/ui/toast";

export function CopyButton({ value, label = "Salin", copiedMessage = "Disalin.", ...props }: { value: string; label?: string; copiedMessage?: string } & Omit<ButtonProps, "onClick" | "value">) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="secondary"
      size="sm"
      {...props}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          notify.success(copiedMessage);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          notify.error("Tidak bisa menyalin otomatis. Salin manual dari kolom teks.");
        }
      }}
    >
      {copied ? <Check /> : <Copy />}
      {props.size === "icon" ? <span className="sr-only">{label}</span> : label}
    </Button>
  );
}
