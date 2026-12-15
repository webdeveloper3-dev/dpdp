/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"]
      },
      colors: {
        canvas: "var(--bg-canvas)",
        surface: "var(--bg-surface)",
        subtle: "var(--bg-subtle)",
        hover: "var(--bg-hover)",
        hairline: "var(--border-hairline)",
        ink: {
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-muted)"
        },
        brand: {
          DEFAULT: "var(--accent)",
          hover: "var(--accent-hover)",
          secondary: "var(--accent-secondary)"
        }
      },
      borderRadius: {
        none: "0px",
        sm: "2px",
        DEFAULT: "3px",
        md: "3px",
        lg: "3px",
        xl: "3px",
        "2xl": "4px",
        full: "9999px"
      },
      boxShadow: {
        soft: "none",
        elevated: "0 2px 6px rgba(30, 36, 43, 0.08)"
      }
    }
  },
  plugins: []
};
