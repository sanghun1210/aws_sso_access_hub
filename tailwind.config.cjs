module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: ["class"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Pretendard", "IBM Plex Sans", "ui-sans-serif", "system-ui"],
        body: ["Pretendard", "IBM Plex Sans", "ui-sans-serif", "system-ui"],
      },
      colors: {
        ink: {
          900: "rgb(var(--ink-900) / <alpha-value>)",
          800: "rgb(var(--ink-800) / <alpha-value>)",
          700: "rgb(var(--ink-700) / <alpha-value>)",
          600: "rgb(var(--ink-600) / <alpha-value>)",
          200: "rgb(var(--ink-200) / <alpha-value>)",
          100: "rgb(var(--ink-100) / <alpha-value>)",
        },
        indigo: {
          600: "rgb(var(--indigo-600) / <alpha-value>)",
          500: "rgb(var(--indigo-500) / <alpha-value>)",
          200: "rgb(var(--indigo-200) / <alpha-value>)",
        },
        amber: {
          600: "rgb(var(--amber-600) / <alpha-value>)",
          500: "rgb(var(--amber-500) / <alpha-value>)",
          200: "rgb(var(--amber-200) / <alpha-value>)",
        },
        sky: {
          600: "rgb(var(--sky-600) / <alpha-value>)",
          500: "rgb(var(--sky-500) / <alpha-value>)",
          200: "rgb(var(--sky-200) / <alpha-value>)",
        },
      },
      boxShadow: {
        soft: "0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)",
        "soft-dark": "0 12px 30px rgba(17, 21, 31, 0.12)",
        "glow-indigo": "0 0 24px rgba(99, 102, 241, 0.2), 0 0 48px rgba(99, 102, 241, 0.1)",
        "glow-amber": "0 0 24px rgba(251, 146, 60, 0.15), 0 0 48px rgba(251, 146, 60, 0.08)",
        "glow-sky": "0 0 24px rgba(59, 130, 246, 0.15), 0 0 48px rgba(59, 130, 246, 0.08)",
        xl: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
        lg: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)",
      },
      animation: {
        "fade-in": "fadeIn 0.5s ease-out",
        "slide-up": "slideUp 0.4s ease-out",
        "float": "float 3s ease-in-out infinite",
        "scale-in": "scaleIn 0.3s ease-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { transform: "translateY(20px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        scaleIn: {
          "0%": { transform: "scale(0.95)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};
