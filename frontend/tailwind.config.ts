import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        terracotta: {
          DEFAULT: "var(--color-terracotta)",
          deep: "var(--color-terracotta-deep)",
          soft: "var(--color-terracotta-soft)",
        },
        "lavender-grey": "var(--color-lavender-grey)",
        olive: {
          DEFAULT: "var(--color-olive)",
          deep: "var(--color-olive-deep)",
        },
        ivory: {
          DEFAULT: "var(--color-ivory)",
          warm: "var(--color-ivory-warm)",
        },
        "dark-olive": "var(--color-dark-olive)",
        "soft-border": "var(--color-soft-border)",
        surface: "var(--color-surface)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        heading: ["Manrope", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Playfair Display", "Georgia", "serif"],
      },
      boxShadow: {
        editorial: "0 24px 64px -32px rgba(66, 75, 53, 0.22)",
        card: "0 10px 30px -18px rgba(66, 75, 53, 0.16)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
    },
  },
  plugins: [],
} satisfies Config;
