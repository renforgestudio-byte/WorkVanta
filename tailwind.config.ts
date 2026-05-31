import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{ts,tsx,js,jsx,mdx}"
  ],
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        "2xl": "1400px"
      }
    },
    extend: {
      colors: {
        sidebar: {
          DEFAULT: "#06162D",
          hover: "#0B2244",
          active: "#5B2BFF",
          accent: "#16C7D9",
          text: "#CBD5E1",
          muted: "#7C8AA6"
        },
        brand: {
          navy: "#06162D",
          // Surface / text / border tokens are CSS-variable driven so they can
          // flip under [data-theme="dark"]. Light values equal the original hex.
          deep: "rgb(var(--deep) / <alpha-value>)",
          ink: "rgb(var(--ink) / <alpha-value>)",
          muted: "rgb(var(--muted) / <alpha-value>)",
          border: "rgb(var(--border) / <alpha-value>)",
          background: "rgb(var(--background) / <alpha-value>)",
          surface: "rgb(var(--surface) / <alpha-value>)",
          subtle: "rgb(var(--subtle) / <alpha-value>)",
          // Accent colors are identical in both themes.
          blue: "#2563EB",
          violet: "#5B2BFF",
          cyan: "#16C7D9",
          success: "#16A34A",
          warning: "#F59E0B",
          danger: "#EF4444"
        }
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Inter",
          "Helvetica Neue",
          "Arial",
          "sans-serif"
        ]
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1rem",
        "3xl": "1.25rem"
      },
      boxShadow: {
        card: "0 1px 2px rgba(15,23,42,0.04), 0 1px 3px rgba(15,23,42,0.06)",
        elevated: "0 8px 24px rgba(15,23,42,0.08)"
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" }
        }
      },
      animation: {
        "fade-in": "fade-in 200ms ease-out"
      }
    }
  },
  plugins: []
};

export default config;
