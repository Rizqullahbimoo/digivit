import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Usher",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Halaman usher bermode gelap (desain 10). */
export const viewport: Viewport = { themeColor: "#0F172A", colorScheme: "dark" };

export default function UsherLayout({ children }: LayoutProps<"/u/[token]">) {
  return <div className="flex min-h-dvh flex-1 flex-col bg-gray-900">{children}</div>;
}
