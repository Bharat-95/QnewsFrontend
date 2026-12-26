import { Inter, Poppins, Ramabhadra } from "next/font/google";
import localFont from "next/font/local";

// Loaded once and exposed as CSS variables (see tailwind.config.js fontFamily).
export const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
export const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});
// Self-hosted: Google serves this family from URLs that the Turbopack build on
// Vercel cannot fetch ("next/font/google queries have exactly one entry").
// Telugu subset of the variable font, weights 400-700 (from Google Fonts, OFL).
export const notoTelugu = localFont({
  src: "../app/fonts/NotoSansTelugu-Telugu.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--font-noto-te",
  display: "swap",
  // 124 KB: not preloaded, so it never competes with the first photo. Phones
  // show their built-in Telugu font until it arrives.
  preload: false,
  fallback: ["Noto Sans Telugu", "system-ui", "sans-serif"],
});
export const ramabhadra = Ramabhadra({
  subsets: ["telugu"],
  weight: "400",
  variable: "--font-ramabhadra",
  display: "swap",
  preload: false,
});

export const fontVariables = [inter.variable, poppins.variable, notoTelugu.variable, ramabhadra.variable].join(" ");
