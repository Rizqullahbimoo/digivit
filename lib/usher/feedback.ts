"use client";

import type { ScanOutcome } from "@/lib/domain/checkin";

/**
 * Umpan balik suara & getar saat scan (PRD US-U01 [Asumsi PRD]). Bisa dimatikan usher.
 * Nada dibuat dengan Web Audio, tanpa file suara.
 */
let ctx: AudioContext | null = null;

const PATTERN: Record<ScanOutcome, { tones: [number, number][]; vibrate: number[] }> = {
  valid: { tones: [[880, 0.12]], vibrate: [60] },
  duplicate: { tones: [[520, 0.12], [520, 0.12]], vibrate: [80, 80, 80] },
  unknown: { tones: [[220, 0.35]], vibrate: [300] },
};

export function scanFeedback(outcome: ScanOutcome, soundOn: boolean) {
  const p = PATTERN[outcome];
  try {
    navigator.vibrate?.(p.vibrate);
  } catch {
    /* tidak didukung (mis. iOS) */
  }
  if (!soundOn) return;
  try {
    ctx ??= new AudioContext();
    let t = ctx.currentTime;
    for (const [freq, dur] of p.tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur);
      t += dur + 0.06;
    }
  } catch {
    /* audio diblokir browser */
  }
}
