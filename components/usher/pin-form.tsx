"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { usherLogin } from "@/lib/actions/usher";

/** Isian PIN 6 digit (desain 10.1): angka besar, keyboard angka, pesan galat jelas. */
export function PinForm({ token }: { token: string }) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (pin.length !== 6) {
          setError("PIN terdiri dari 6 angka.");
          return;
        }
        setBusy(true);
        setError(null);
        const r = await usherLogin(token, pin);
        if (!r.ok) {
          setBusy(false);
          setError(r.message);
          setPin("");
          return;
        }
        router.replace(`/u/${token}/scan`);
      }}
    >
      <label htmlFor="usher-pin" className="text-body font-semibold">
        Masukkan PIN
      </label>
      <input
        id="usher-pin"
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
        autoFocus
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "pin-error" : "pin-help"}
        className="focus-ring h-16 w-full rounded-input border border-border-strong bg-surface text-center text-[2rem] font-semibold tracking-[0.5em] tabular-nums text-fg aria-invalid:border-danger"
      />
      {error ? (
        <p id="pin-error" role="alert" className="text-body-sm text-danger-fg">
          {error}
        </p>
      ) : (
        <p id="pin-help" className="text-body-sm text-fg-muted">
          PIN 6 angka diberikan admin bersama link ini.
        </p>
      )}
      <Button type="submit" size="lg" fullWidth loading={busy} loadingText="Memeriksa…">
        Masuk
      </Button>
    </form>
  );
}
