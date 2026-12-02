import type { Metadata } from "next";
import { Cormorant_Garamond } from "next/font/google";

/** Cormorant Garamond hanya dimuat di sini (dan nanti di route template undangan), bukan di seluruh aplikasi. */
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Design System",
  robots: { index: false, follow: false },
};

export default function DesignSystemLayout({ children }: LayoutProps<"/design-system">) {
  return <div className={`${cormorant.variable} contents`}>{children}</div>;
}
