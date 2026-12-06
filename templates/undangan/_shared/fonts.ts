import { Cormorant_Garamond } from "next/font/google";

/** Cormorant Garamond hanya untuk template undangan tertentu (prompt desain 3.2), tidak global. */
export const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});
