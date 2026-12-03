"use client";

import jsQR from "jsqr";
import { CameraOff, Flashlight, FlashlightOff, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

/**
 * Pemindai QR kamera belakang (PRD F-CHK-01, desain 10.2).
 * Pustaka: BarcodeDetector bawaan browser bila ada (Chrome Android), cadangan jsQR
 * (Safari iOS). Dipilih karena ringan dan tanpa layanan luar.
 */

type BarcodeDetectorLike = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
declare global {
  interface Window {
    BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
  }
}

type CamError = { title: string; body: string };

// QR yang masih di depan kamera setelah layar hasil ditutup tidak langsung terbaca ulang.
const SAME_CODE_COOLDOWN_MS = 5000;
const SCAN_INTERVAL_MS = 160;

function explain(e: unknown): CamError {
  const name = e instanceof DOMException ? e.name : "";
  if (!window.isSecureContext) return { title: "Kamera butuh koneksi aman", body: "Buka halaman ini lewat alamat https:// agar kamera bisa dipakai. Sementara itu, gunakan Cari Nama." };
  if (name === "NotAllowedError" || name === "SecurityError")
    return { title: "Izin kamera ditolak", body: "Ketuk ikon gembok/kamera di bilah alamat, izinkan Kamera, lalu tekan Coba Lagi. Sementara itu, gunakan Cari Nama." };
  if (name === "NotFoundError" || name === "OverconstrainedError") return { title: "Kamera tidak ditemukan", body: "Perangkat ini tidak punya kamera yang bisa dipakai. Gunakan Cari Nama untuk check-in." };
  if (name === "NotReadableError") return { title: "Kamera sedang dipakai aplikasi lain", body: "Tutup aplikasi lain yang memakai kamera, lalu tekan Coba Lagi." };
  return { title: "Kamera tidak bisa dibuka", body: "Tekan Coba Lagi. Bila tetap gagal, gunakan Cari Nama." };
}

export function QrScanner({ paused, onCode }: { paused: boolean; onCode: (text: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<BarcodeDetectorLike | null>(null);
  const lastRef = useRef<{ text: string; at: number }>({ text: "", at: 0 });
  const pausedRef = useRef(paused);
  const onCodeRef = useRef(onCode);
  const [error, setError] = useState<CamError | null>(null);
  const [ready, setReady] = useState(false);
  const [torch, setTorch] = useState<boolean | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    pausedRef.current = paused;
    onCodeRef.current = onCode;
  }, [paused, onCode]);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new DOMException("no media", window.isSecureContext ? "NotFoundError" : "SecurityError");
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current!;
        video.srcObject = stream;
        await video.play();
        const caps = stream.getVideoTracks()[0]?.getCapabilities?.() as MediaTrackCapabilities & { torch?: boolean };
        setTorch(caps?.torch ? false : null);
        if (window.BarcodeDetector) {
          try {
            detectorRef.current = new window.BarcodeDetector({ formats: ["qr_code"] });
          } catch {
            detectorRef.current = null;
          }
        }
        setError(null);
        setReady(true);
        loop();
      } catch (e) {
        if (!cancelled) setError(explain(e));
      }
    }

    async function decode(video: HTMLVideoElement): Promise<string | null> {
      if (detectorRef.current) {
        const codes = await detectorRef.current.detect(video).catch(() => []);
        return codes[0]?.rawValue ?? null;
      }
      const w = video.videoWidth;
      const h = video.videoHeight;
      if (!w || !h) return null;
      const scale = Math.min(1, 640 / Math.max(w, h));
      const canvas = (canvasRef.current ??= document.createElement("canvas"));
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      return jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" })?.data ?? null;
    }

    async function loop() {
      if (cancelled) return;
      const video = videoRef.current;
      if (video && !pausedRef.current && video.readyState >= 2) {
        const text = await decode(video);
        const now = Date.now();
        if (text && !(text === lastRef.current.text && now - lastRef.current.at < SAME_CODE_COOLDOWN_MS)) {
          lastRef.current = { text, at: now };
          onCodeRef.current(text);
        }
      }
      timer = setTimeout(loop, SCAN_INTERVAL_MS);
    }

    void start();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      stop();
    };
  }, [attempt, stop]);

  // Setelah layar hasil ditutup, kode yang sama boleh dipindai lagi setelah jeda singkat.
  useEffect(() => {
    if (!paused) lastRef.current = { text: lastRef.current.text, at: Date.now() };
  }, [paused]);

  async function toggleTorch() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || torch === null) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] });
      setTorch(!torch);
    } catch {
      setTorch(null);
    }
  }

  if (error) {
    return (
      <div role="alert" className="flex aspect-square w-full flex-col items-center justify-center gap-4 rounded-card-lg border-2 border-dashed border-gray-600 bg-gray-800 p-6 text-center text-white">
        <CameraOff aria-hidden className="size-12 text-gray-300" />
        <p className="text-h4 font-semibold">{error.title}</p>
        <p className="text-body text-gray-300">{error.body}</p>
        <Button
          variant="secondary"
          onClick={() => {
            setError(null);
            setReady(false);
            setAttempt((n) => n + 1);
          }}
        >
          <RefreshCw />
          Coba Lagi
        </Button>
      </div>
    );
  }

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-card-lg bg-black">
      <video ref={videoRef} playsInline muted aria-label="Tampilan kamera pemindai QR" className="size-full object-cover" />
      {/* Bingkai bidik */}
      <div aria-hidden className="pointer-events-none absolute inset-[14%] rounded-card-lg border-4 border-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
      {!ready ? <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-body text-white">Membuka kamera…</p> : null}
      {paused ? <div aria-hidden className="absolute inset-0 bg-black/60" /> : null}
      {torch !== null ? (
        <button
          type="button"
          onClick={toggleTorch}
          aria-pressed={torch}
          aria-label={torch ? "Matikan senter" : "Nyalakan senter"}
          className="btn-raised focus-ring absolute right-3 bottom-3 flex size-12 items-center justify-center rounded-full bg-black/60 text-white"
        >
          {torch ? <FlashlightOff className="size-6" /> : <Flashlight className="size-6" />}
        </button>
      ) : null}
    </div>
  );
}
