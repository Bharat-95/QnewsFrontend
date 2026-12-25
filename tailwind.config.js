/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        // Q News saffron, from the logo.
        brand: {
          50: "#fff6ed",
          100: "#ffead4",
          200: "#ffd1a8",
          300: "#ffb070",
          400: "#ff8a3d",
          500: "#f76b15",
          600: "#e5520b",
          700: "#be3c0b",
          800: "#973111",
          900: "#7a2a11",
        },
        ink: {
          DEFAULT: "#1c1917",
          soft: "#44403c",
          muted: "#78716c",
          line: "#ece7e2",
        },
        paper: "#fbf8f5",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-poppins)", "var(--font-inter)", "system-ui", "sans-serif"],
        te: ["var(--font-noto-te)", "var(--font-inter)", "sans-serif"],
        tehead: ["var(--font-ramabhadra)", "var(--font-noto-te)", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(28,25,23,.04), 0 4px 16px -4px rgba(28,25,23,.08)",
        lift: "0 2px 4px rgba(28,25,23,.05), 0 16px 32px -8px rgba(28,25,23,.18)",
        header: "0 1px 0 rgba(28,25,23,.06), 0 8px 24px -12px rgba(28,25,23,.12)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(100%)" } },
        fadeUp: { "0%": { opacity: 0, transform: "translateY(8px)" }, "100%": { opacity: 1, transform: "none" } },
        ticker: { "0%": { transform: "translateX(0)" }, "100%": { transform: "translateX(-50%)" } },
        pulseDot: { "0%,100%": { opacity: 1 }, "50%": { opacity: 0.35 } },
      },
      animation: {
        shimmer: "shimmer 1.6s infinite",
        "fade-up": "fadeUp .45s ease-out both",
        ticker: "ticker 60s linear infinite",
        "pulse-dot": "pulseDot 1.4s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwind-scrollbar-hide")],
};
