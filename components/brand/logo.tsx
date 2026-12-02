import type { SVGProps } from "react";
import { cn } from "@/lib/utils";
import { BRAND_COLORS, MARK, WORDMARK } from "./logo-paths";

/**
 * tone:
 * - "default": navy + titik emas, untuk latar terang
 * - "inverse": putih + titik emas, untuk latar navy/gelap
 * - "mono":    satu warna mengikuti `currentColor` (cetak hitam-putih, watermark)
 */
export type LogoTone = "default" | "inverse" | "mono";

function colors(tone: LogoTone) {
  if (tone === "inverse") return { ink: BRAND_COLORS.white, dot: BRAND_COLORS.gold };
  if (tone === "mono") return { ink: "currentColor", dot: "currentColor" };
  return { ink: BRAND_COLORS.navy, dot: BRAND_COLORS.gold };
}

type BaseProps = Omit<SVGProps<SVGSVGElement>, "children"> & {
  tone?: LogoTone;
  /** Teks alternatif. Kosongkan (`""`) bila logo hanya dekoratif di samping teks "Digivit". */
  title?: string;
};

function a11y(title: string | undefined) {
  return title
    ? ({ role: "img", "aria-label": title } as const)
    : ({ "aria-hidden": true } as const);
}

function MarkShapes({ tone, x = 0, y = 0 }: { tone: LogoTone; x?: number; y?: number }) {
  const c = colors(tone);
  return (
    <g transform={x || y ? `translate(${x} ${y})` : undefined}>
      <path
        d={MARK.d}
        fill="none"
        stroke={c.ink}
        strokeWidth={MARK.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={MARK.dot.cx} cy={MARK.dot.cy} r={MARK.dot.r} fill={c.dot} />
    </g>
  );
}

function WordmarkShapes({
  tone,
  x = 0,
  y = 0,
  scale = 1,
}: {
  tone: LogoTone;
  x?: number;
  y?: number;
  scale?: number;
}) {
  const c = colors(tone);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {WORDMARK.strokes.map((d) => (
        <path key={d} d={d} fill="none" stroke={c.ink} strokeWidth={WORDMARK.strokeWidth} />
      ))}
      {WORDMARK.fills.map((d) => (
        <path key={d} d={d} fill={c.ink} />
      ))}
    </g>
  );
}

/** Icon mark: simbol saja. */
export function LogoMark({ tone = "default", title = "Digivit", className, ...props }: BaseProps) {
  return (
    <svg viewBox={MARK.viewBox} className={cn("h-10 w-10 shrink-0", className)} {...a11y(title)} {...props}>
      <MarkShapes tone={tone} />
    </svg>
  );
}

/** Secondary logo: wordmark horizontal DIGIVIT. */
export function LogoWordmark({ tone = "default", title = "Digivit", className, ...props }: BaseProps) {
  return (
    <svg viewBox={WORDMARK.viewBox} className={cn("h-5 w-auto", className)} {...a11y(title)} {...props}>
      <WordmarkShapes tone={tone} />
    </svg>
  );
}

/**
 * Primary logo: simbol + wordmark.
 * layout="horizontal" untuk header/sidebar; "stacked" untuk cover, invoice, media sosial.
 */
export function Logo({
  tone = "default",
  title = "Digivit",
  layout = "horizontal",
  className,
  ...props
}: BaseProps & { layout?: "horizontal" | "stacked" }) {
  if (layout === "stacked") {
    // simbol 48 di atas, wordmark skala 0.75 (lebar 96) di bawah
    return (
      <svg viewBox="0 0 96 78" className={cn("h-20 w-auto", className)} {...a11y(title)} {...props}>
        <MarkShapes tone={tone} x={24} y={0} />
        <WordmarkShapes tone={tone} x={0} y={60} scale={0.75} />
      </svg>
    );
  }
  // simbol 48 + jarak 10 + wordmark 128 (tinggi 24, berada di tengah vertikal)
  return (
    <svg viewBox="0 0 186 48" className={cn("h-9 w-auto", className)} {...a11y(title)} {...props}>
      <MarkShapes tone={tone} />
      <WordmarkShapes tone={tone} x={58} y={12} />
    </svg>
  );
}
