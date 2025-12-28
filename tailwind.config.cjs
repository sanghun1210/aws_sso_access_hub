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
        mint: {
          600: "rgb(var(--mint-600) / <alpha-value>)",
          500: "rgb(var(--mint-500) / <alpha-value>)",
          200: "rgb(var(--mint-200) / <alpha-value>)",
        },
        amber: {
          500: "rgb(var(--amber-500) / <alpha-value>)",
          200: "rgb(var(--amber-200) / <alpha-value>)",
        },
        sky: {
          500: "rgb(var(--sky-500) / <alpha-value>)",
          200: "rgb(var(--sky-200) / <alpha-value>)",
        },
      },
      boxShadow: {
        soft: "0 12px 30px rgba(17, 21, 31, 0.12)",
      },
    },
  },
  plugins: [],
};
