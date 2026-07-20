/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Single source of truth: these resolve to the CSS variables
        // defined in src/styles/tokens.css, so Tailwind utility classes
        // and the older CSS-variable-based components always render the
        // exact same brand colors, in both light and dark mode.
        signal: {
          teal: "var(--signal-teal)",
          "teal-soft": "var(--signal-teal-soft)",
          amber: "var(--signal-amber)",
          "amber-soft": "var(--signal-amber-soft)",
          red: "var(--signal-red)",
          "red-soft": "var(--signal-red-soft)",
          blue: "var(--signal-blue)",
          "blue-soft": "var(--signal-blue-soft)",
          purple: "var(--signal-purple)",
          "purple-soft": "var(--signal-purple-soft)",
        },
        ink: {
          950: "var(--ink-950)",
          900: "var(--ink-900)",
          800: "var(--ink-800)",
          700: "var(--ink-700)",
        },
      },
      boxShadow: {
        soft: "0 1px 2px rgba(15,18,22,0.06), 0 8px 24px rgba(15,18,22,0.08)",
        glass: "0 8px 32px rgba(31, 41, 55, 0.12)",
      },
      backdropBlur: {
        xs: "2px",
      },
      keyframes: {
        "fade-in": { "0%": { opacity: 0, transform: "translateY(4px)" }, "100%": { opacity: 1, transform: "translateY(0)" } },
        "pulse-soft": { "0%,100%": { opacity: 1 }, "50%": { opacity: 0.5 } },
      },
      animation: {
        "fade-in": "fade-in 0.25s ease-out",
        "pulse-soft": "pulse-soft 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};