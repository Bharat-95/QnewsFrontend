import { Inter, Poppins, Noto_Sans_Telugu, Ramabhadra } from "next/font/google";

// Loaded once and exposed as CSS variables (see tailwind.config.js fontFamily).
export const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
export const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});
export const notoTelugu = Noto_Sans_Telugu({
  subsets: ["telugu"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-te",
  display: "swap",
});
export const ramabhadra = Ramabhadra({
  subsets: ["telugu"],
  weight: "400",
  variable: "--font-ramabhadra",
  display: "swap",
});

export const fontVariables = [inter.variable, poppins.variable, notoTelugu.variable, ramabhadra.variable].join(" ");
