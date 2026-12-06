"use client";

import { Music, Pause } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { MusicTrack } from "@/config/music";
import { cn } from "@/lib/utils";

/**
 * Musik latar. Keputusan founder 2026-12-06 (diperbarui): musik DIPUTAR OTOMATIS saat tamu
 * membuka undangan, bila pesanan memakai musik. Browser memblokir suara sebelum ada interaksi,
 * jadi: coba putar saat halaman terbuka; bila diblokir, mulai pada sentuhan/klik/tombol pertama
 * (biasanya "Buka Undangan"). Tombol jeda selalu ada; bila tamu menjeda, tidak diputar lagi
 * otomatis. Pratinjau editor (autoplay=false) tidak memutar sendiri. Musik berhenti saat tab
 * disembunyikan dan lanjut saat kembali.
 */
export function MusicToggle({ track, autoplay = false, className }: { track: MusicTrack; autoplay?: boolean; className?: string }) {
  const [playing, setPlaying] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const userPaused = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => () => stopRef.current?.(), []);

  useEffect(() => {
    if (!autoplay) return;
    let cancelled = false;
    const events = ["pointerdown", "keydown", "touchend"] as const;
    const remove = () => events.forEach((e) => document.removeEventListener(e, onGesture, true));
    // Bagian sinkron start() harus berjalan di dalam event gesture agar diizinkan browser.
    const attempt = () => {
      if (stopRef.current || userPaused.current) return Promise.resolve(true);
      const h = start(track);
      return h.started.then((ok) => {
        if (cancelled || !ok || stopRef.current || userPaused.current) {
          h.stop();
          return cancelled || stopRef.current !== null || userPaused.current;
        }
        stopRef.current = h.stop;
        setPlaying(true);
        return true;
      });
    };
    function onGesture(e: Event) {
      if (buttonRef.current?.contains(e.target as Node)) return; // tombol musik ditangani toggle()
      void attempt().then((ok) => ok && remove());
    }
    void attempt().then((ok) => {
      if (!ok && !cancelled) events.forEach((e) => document.addEventListener(e, onGesture, true));
    });
    return () => {
      cancelled = true;
      remove();
    };
  }, [autoplay, track]);

  // Jeda saat tab disembunyikan, lanjut saat kembali (bila tamu tidak menjeda).
  useEffect(() => {
    let resume = false;
    function onVis() {
      if (document.hidden && stopRef.current) {
        stopRef.current();
        stopRef.current = null;
        resume = true;
        setPlaying(false);
      } else if (!document.hidden && resume && !userPaused.current) {
        resume = false;
        const h = start(track);
        void h.started.then((ok) => {
          if (ok && !stopRef.current) {
            stopRef.current = h.stop;
            setPlaying(true);
          } else h.stop();
        });
      }
    }
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [track]);

  function toggle() {
    if (playing) {
      stopRef.current?.();
      stopRef.current = null;
      userPaused.current = true;
      setPlaying(false);
      return;
    }
    userPaused.current = false;
    const h = start(track);
    stopRef.current = h.stop;
    setPlaying(true);
    void h.started.then((ok) => {
      if (!ok && stopRef.current === h.stop) {
        h.stop();
        stopRef.current = null;
        setPlaying(false);
      }
    });
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={toggle}
      aria-pressed={playing}
      aria-label={playing ? "Jeda musik" : `Putar musik: ${track.title}`}
      className={cn(
        "btn-raised fixed bottom-4 right-4 z-40 flex size-12 items-center justify-center rounded-full border border-(--inv-on-primary)/30 bg-(--inv-primary) text-(--inv-on-primary)",
        className,
      )}
    >
      {playing ? <Pause aria-hidden className="size-5" /> : <Music aria-hidden className="size-5" />}
    </button>
  );
}

type Handle = { stop: () => void; started: Promise<boolean> };

function start(track: MusicTrack): Handle {
  return track.kind === "synth" ? startSynth(track.preset) : startFile(track.src);
}

function startFile(src: string): Handle {
  const a = new Audio(src);
  a.loop = true;
  a.volume = 0.6;
  const started = a.play().then(
    () => true,
    () => false,
  );
  return {
    started,
    stop: () => {
      a.pause();
      a.removeAttribute("src");
      a.load();
    },
  };
}

/* ----------------------------- Nada sintetis ----------------------------- */

const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
/** Progresi lembut I–vi–IV–V (C mayor) dalam nomor MIDI. */
const CHORDS = [
  [60, 64, 67, 72],
  [57, 60, 64, 69],
  [53, 57, 60, 65],
  [55, 59, 62, 67],
];

function startSynth(preset: "lembut" | "riang"): Handle {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  // Tanpa izin browser, konteks tetap "suspended": anggap gagal setelah jeda singkat.
  const started: Promise<boolean> =
    ctx.state === "running"
      ? Promise.resolve(true)
      : Promise.race([ctx.resume().then(() => (ctx.state as string) === "running"), new Promise<boolean>((r) => window.setTimeout(() => r(false), 400))]);
  const master = ctx.createGain();
  master.gain.value = 0;
  master.gain.linearRampToValueAtTime(preset === "lembut" ? 0.16 : 0.13, ctx.currentTime + 1.2);
  // Gema sederhana agar terdengar lebih lembut.
  const delay = ctx.createDelay();
  delay.delayTime.value = 0.32;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.28;
  delay.connect(feedback).connect(delay);
  delay.connect(master);
  master.connect(ctx.destination);

  const step = preset === "lembut" ? 0.42 : 0.24;
  const pattern = preset === "lembut" ? [0, 1, 2, 3, 2, 1, 0, 2] : [0, 2, 1, 3, 2, 3, 1, 2];
  let i = 0;
  let next = ctx.currentTime + 0.1;

  function pluck(freq: number, at: number, len: number, vol: number, type: OscillatorType) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g);
    g.connect(master);
    g.connect(delay);
    o.start(at);
    o.stop(at + len + 0.05);
  }

  const timer = window.setInterval(() => {
    while (next < ctx.currentTime + 0.6) {
      const bar = Math.floor(i / pattern.length) % CHORDS.length;
      const chord = CHORDS[bar];
      pluck(NOTE(chord[pattern[i % pattern.length]] + 12), next, step * 3, 0.5, "sine");
      if (i % pattern.length === 0) {
        pluck(NOTE(chord[0] - 12), next, step * pattern.length, 0.35, "triangle");
        pluck(NOTE(chord[1]), next, step * pattern.length * 0.8, 0.12, "sine");
      }
      next += step;
      i++;
    }
  }, 150);

  let stopped = false;
  return {
    started,
    stop: () => {
      if (stopped) return;
      stopped = true;
      window.clearInterval(timer);
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
      window.setTimeout(() => void ctx.close().catch(() => {}), 400);
    },
  };
}
