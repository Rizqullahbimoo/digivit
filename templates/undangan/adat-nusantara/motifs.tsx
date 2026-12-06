import type { FC } from "react";
import type { AdatCultureId } from "./cultures";

/**
 * Motif per budaya untuk template Adat/Nusantara. Digambar ulang secara SEDERHANA dan geometris
 * (bukan salinan kain/ukiran tertentu). Setiap budaya hanya memakai motifnya sendiri:
 * - Jawa: kawung (latar), parang (pita), tumpal (pemisah), ukiran sulur (sudut)
 * - Sunda: lereng Priangan (latar & pita), kujang (pemisah & lambang)
 * - Minang: pucuak rabuang (latar), itiak pulang patang (pita), gonjong rumah gadang (pemisah)
 * - Aceh: bungong jeumpa (latar & lambang), pintu Aceh (pita & pemisah)
 * - Lampung: belah ketupat tapis (latar), kapal tapis (pita), siger (pemisah & lambang)
 * - Batak: gorga simeol-meol (latar & lambang), ipon-ipon (pita)
 * Warna dari palet (accent/on-primary), tidak ada warna tetap di komponen.
 */
export type MotifSet = {
  /** <pattern> latar (`dgv-<budaya>-bg`) & pita (`dgv-<budaya>-band`). */
  Defs: FC;
  /** Ornamen pemisah kecil di bawah judul bagian (rasio tetap, tidak meregang). */
  Divider: FC<{ className?: string }>;
  /** Lambang di antara nama mempelai. */
  Emblem: FC<{ className?: string }>;
  /** Ornamen sudut bingkai sampul (opsional). */
  Corner?: FC<{ className?: string }>;
};

const A = "stroke-(--inv-accent)";
const AF = "fill-(--inv-accent)";

/* --------------------------------- Jawa --------------------------------- */

const jawa: MotifSet = {
  Defs: () => (
    <>
      <pattern id="dgv-jawa-bg" width="40" height="40" patternUnits="userSpaceOnUse">
        <g className={`fill-none ${A}`} strokeWidth="1.2">
          <ellipse cx="20" cy="9" rx="6" ry="9" />
          <ellipse cx="20" cy="31" rx="6" ry="9" />
          <ellipse cx="9" cy="20" rx="9" ry="6" />
          <ellipse cx="31" cy="20" rx="9" ry="6" />
        </g>
        {[
          [20, 20],
          [0, 0],
          [40, 0],
          [0, 40],
          [40, 40],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" className={AF} />
        ))}
      </pattern>
      <pattern id="dgv-jawa-band" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <path d="M0 14c4-6 10-6 14 0s10 6 14 0" className={`fill-none ${A}`} strokeWidth="2" />
        <circle cx="7" cy="20" r="1.6" className={AF} />
      </pattern>
    </>
  ),
  Divider: ({ className }) => (
    <svg viewBox="0 0 120 20" className={className} aria-hidden>
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M${i * 20} 19 L${i * 20 + 10} 3 L${i * 20 + 20} 19 Z`} className={`fill-none ${A}`} strokeWidth="1.2" />
      ))}
      <path d="M0 19.4H120" className={A} strokeWidth="1.2" />
    </svg>
  ),
  Emblem: ({ className }) => (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <g className={`fill-(--inv-accent)/25 ${A}`} strokeWidth="1.2">
        <ellipse cx="20" cy="9" rx="6" ry="9" />
        <ellipse cx="20" cy="31" rx="6" ry="9" />
        <ellipse cx="9" cy="20" rx="9" ry="6" />
        <ellipse cx="31" cy="20" rx="9" ry="6" />
      </g>
      <circle cx="20" cy="20" r="2.2" className={AF} />
    </svg>
  ),
  Corner: ({ className }) => (
    <svg viewBox="0 0 56 56" className={className} aria-hidden fill="none">
      <path className={A} strokeWidth="1.3" d="M6 50V12a6 6 0 0 1 6-6h38M12 40c0-10 6-16 16-16M16 30c4 0 6-3 6-7M24 12c0 6 4 10 10 10" />
      <circle cx="28" cy="24" r="2" className={AF} />
    </svg>
  ),
};

/* --------------------------------- Sunda -------------------------------- */

/** Kujang (disederhanakan): bilah melengkung dengan lubang dan gagang. */
const KUJANG = "M10 1c6 6 7 15 4 22 2 2 2 5 0 7l-1 1v9h-6v-9c-3-3-2-9 0-13-2-5-1-12 3-17Z";

const sunda: MotifSet = {
  Defs: () => (
    <>
      <pattern id="dgv-sunda-bg" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
        <path d="M0 4H34M0 9H34" className={A} strokeWidth="1.1" />
        {[8, 25].map((x) => (
          <g key={x} className={AF}>
            <circle cx={x} cy="22" r="1.6" />
            <circle cx={x - 3.4} cy="22" r="1.1" />
            <circle cx={x + 3.4} cy="22" r="1.1" />
            <circle cx={x} cy="18.6" r="1.1" />
            <circle cx={x} cy="25.4" r="1.1" />
          </g>
        ))}
      </pattern>
      <pattern id="dgv-sunda-band" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
        <path d="M0 3H16M0 6H16" className={A} strokeWidth="1.2" />
        <circle cx="8" cy="12" r="1.5" className={AF} />
      </pattern>
    </>
  ),
  Divider: ({ className }) => (
    <svg viewBox="0 0 120 24" className={className} aria-hidden>
      <path d="M4 12H46M74 12H116" className={A} strokeWidth="1.2" />
      <g transform="translate(50 2) scale(0.5)">
        <path d={KUJANG} className={`fill-(--inv-accent)/30 ${A}`} strokeWidth="2" />
      </g>
      <g transform="translate(70 2) scale(-0.5 0.5)">
        <path d={KUJANG} className={`fill-(--inv-accent)/30 ${A}`} strokeWidth="2" />
      </g>
      <circle cx="60" cy="12" r="1.8" className={AF} />
    </svg>
  ),
  Emblem: ({ className }) => (
    <svg viewBox="0 0 20 42" className={className} aria-hidden>
      <path d={KUJANG} className={`fill-(--inv-accent)/25 ${A}`} strokeWidth="1.2" />
      <circle cx="11" cy="13" r="1.8" className="fill-(--inv-bg)" />
    </svg>
  ),
};

/* -------------------------------- Minang -------------------------------- */

const minang: MotifSet = {
  Defs: () => (
    <>
      <pattern id="dgv-minang-bg" width="28" height="36" patternUnits="userSpaceOnUse">
        <path d="M14 2L25 34H3Z M14 10V34 M14 16l-5 6M14 16l5 6M14 25l-7 7M14 25l7 7" className={`fill-none ${A}`} strokeWidth="1.1" />
      </pattern>
      <pattern id="dgv-minang-band" width="24" height="28" patternUnits="userSpaceOnUse">
        <path d="M0 18L6 10L12 18L18 10L24 18" className={`fill-none ${A}`} strokeWidth="1.6" />
        <path d="M3 22l2-2 2 2-2 2Z M15 22l2-2 2 2-2 2Z" className={AF} />
      </pattern>
    </>
  ),
  Divider: ({ className }) => (
    <svg viewBox="0 0 120 26" className={className} aria-hidden fill="none">
      <path d="M4 24Q14 22 20 6Q22 15 32 17Q46 19 60 12Q74 19 88 17Q98 15 100 6Q106 22 116 24" className={A} strokeWidth="1.4" />
      <path d="M40 24V18M60 24V14M80 24V18M20 24H100" className={A} strokeWidth="1.1" />
    </svg>
  ),
  Emblem: ({ className }) => (
    <svg viewBox="0 0 64 32" className={className} aria-hidden>
      <path d="M2 30Q8 28 12 6Q14 16 22 17Q28 18 32 12Q36 18 42 17Q50 16 52 6Q56 28 62 30Z" className={`fill-(--inv-accent)/25 ${A}`} strokeWidth="1.2" />
      <path d="M20 30V22H44V30" className={`fill-none ${A}`} strokeWidth="1.1" />
    </svg>
  ),
};

/* --------------------------------- Aceh --------------------------------- */

/** Satu kelopak runcing bungong jeumpa. */
const PETAL = "M0 -11Q4 -5 0 0Q-4 -5 0 -11Z";
const Jeumpa = ({ x, y, s = 1, filled = false }: { x: number; y: number; s?: number; filled?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[45, 135, 225, 315].map((r) => (
      <path key={r} d={PETAL} transform={`rotate(${r})`} className={filled ? `fill-(--inv-accent)/30 ${A}` : `fill-none ${A}`} strokeWidth={1.1 / s} />
    ))}
    <circle r={1.6 / s} className={AF} />
  </g>
);
const PINTU = "M6 26V9L14 3L22 9V26ZM6 14H22M14 14V26M10 18H18";

const aceh: MotifSet = {
  Defs: () => (
    <>
      <pattern id="dgv-aceh-bg" width="44" height="44" patternUnits="userSpaceOnUse">
        <Jeumpa x={11} y={11} />
        <Jeumpa x={33} y={33} />
      </pattern>
      <pattern id="dgv-aceh-band" width="28" height="28" patternUnits="userSpaceOnUse">
        <path d={PINTU} className={`fill-none ${A}`} strokeWidth="1.3" />
      </pattern>
    </>
  ),
  Divider: ({ className }) => (
    <svg viewBox="0 0 120 28" className={className} aria-hidden fill="none">
      <path d="M4 16H44M76 16H116" className={A} strokeWidth="1.2" />
      <g transform="translate(46 0)">
        <path d={PINTU} className={A} strokeWidth="1.3" />
      </g>
    </svg>
  ),
  Emblem: ({ className }) => (
    <svg viewBox="-14 -14 28 28" className={className} aria-hidden>
      <Jeumpa x={0} y={0} s={1.15} filled />
    </svg>
  ),
};

/* -------------------------------- Lampung ------------------------------- */

/** Siger Lampung (disederhanakan): mahkota bergerigi, puncak tengah tertinggi. */
function sigerPath(w: number, h: number, peaks = 9) {
  const base = h - 2;
  const pts: string[] = [`M2 ${base}`];
  for (let i = 0; i < peaks; i++) {
    const x0 = 2 + ((w - 4) / peaks) * i;
    const x1 = x0 + (w - 4) / peaks;
    const mid = (x0 + x1) / 2;
    const center = Math.abs(i - (peaks - 1) / 2) / ((peaks - 1) / 2);
    const top = 2 + center * (h * 0.45);
    pts.push(`Q${x0 + (x1 - x0) * 0.15} ${base - 4} ${mid} ${top}`, `Q${x1 - (x1 - x0) * 0.15} ${base - 4} ${x1} ${base - 2}`);
  }
  pts.push(`Q${w / 2} ${h + 4} 2 ${base}Z`);
  return pts.join(" ");
}

const lampung: MotifSet = {
  Defs: () => (
    <>
      <pattern id="dgv-lampung-bg" width="26" height="26" patternUnits="userSpaceOnUse">
        <path d="M13 2L24 13L13 24L2 13Z M13 8L18 13L13 18L8 13Z" className={`fill-none ${A}`} strokeWidth="1.1" />
        <circle cx="13" cy="13" r="1.3" className={AF} />
      </pattern>
      <pattern id="dgv-lampung-band" width="48" height="28" patternUnits="userSpaceOnUse">
        <path d="M6 18Q24 26 42 18L38 22Q24 27 10 22Z" className={`fill-none ${A}`} strokeWidth="1.3" />
        <path d="M24 19V5M24 6L33 15H24M24 9L17 15H24" className={`fill-none ${A}`} strokeWidth="1.1" />
      </pattern>
    </>
  ),
  Divider: ({ className }) => (
    <svg viewBox="0 0 120 26" className={className} aria-hidden fill="none">
      <path d="M2 20H30M90 20H118" className={A} strokeWidth="1.2" />
      <g transform="translate(32 0)">
        <path d={sigerPath(56, 24)} className={A} strokeWidth="1.2" />
      </g>
    </svg>
  ),
  Emblem: ({ className }) => (
    <svg viewBox="0 0 72 30" className={className} aria-hidden>
      <path d={sigerPath(72, 30)} className={`fill-(--inv-accent)/25 ${A}`} strokeWidth="1.2" />
    </svg>
  ),
};

/* --------------------------------- Batak -------------------------------- */

/** Gorga simeol-meol (disederhanakan): sulur spiral berpasangan. */
const SPIRAL = "M2 12C2 3 14 2 15 9C16 14 9 15 8 11C7.5 9 10 8 11 9.5M15 9C18 16 28 16 30 9";

const batak: MotifSet = {
  Defs: () => (
    <>
      <pattern id="dgv-batak-bg" width="34" height="24" patternUnits="userSpaceOnUse">
        <path d={SPIRAL} className={`fill-none ${A}`} strokeWidth="1.3" strokeLinecap="round" />
      </pattern>
      <pattern id="dgv-batak-band" width="16" height="28" patternUnits="userSpaceOnUse">
        <path d="M0 22L4 12L8 22Z" className={AF} />
        <path d="M8 6L12 16L16 6Z" className="fill-(--inv-on-primary)" />
        <path d="M0 6H16M0 22H16" className="stroke-(--inv-on-primary)" strokeWidth="1" />
      </pattern>
    </>
  ),
  Divider: ({ className }) => (
    <svg viewBox="0 0 120 24" className={className} aria-hidden fill="none">
      <path d="M4 12H40M80 12H116" className={A} strokeWidth="1.2" />
      <g transform="translate(43 0)">
        <path d={SPIRAL} className={A} strokeWidth="1.4" strokeLinecap="round" />
      </g>
      <g transform="translate(77 24) rotate(180)">
        <path d={SPIRAL} className={A} strokeWidth="1.4" strokeLinecap="round" />
      </g>
    </svg>
  ),
  Emblem: ({ className }) => (
    <svg viewBox="0 0 64 26" className={className} aria-hidden fill="none">
      <path d={SPIRAL} className={A} strokeWidth="1.6" strokeLinecap="round" />
      <g transform="translate(64 26) rotate(180)">
        <path d={SPIRAL} className={A} strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </svg>
  ),
};

export const MOTIFS: Record<AdatCultureId, MotifSet> = { jawa, sunda, minang, aceh, lampung, batak };
