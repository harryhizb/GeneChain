/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#0a0a0f",
        card: "#12121a",
        accent: "#00ff88",
        "accent-dim": "#00cc6a",
        "accent-glow": "rgba(0, 255, 136, 0.15)",
        border: "#1e1e2e",
        muted: "#4a4a6a",
        text: "#e2e2f0",
        "text-dim": "#8888aa",
        warning: "#ffaa00",
        danger: "#ff4444",
        info: "#4488ff",
        success: "#00ff88",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
      },
      boxShadow: {
        accent: "0 0 20px rgba(0, 255, 136, 0.3)",
        "accent-sm": "0 0 10px rgba(0, 255, 136, 0.2)",
        card: "0 4px 24px rgba(0, 0, 0, 0.4)",
      },
      animation: {
        "pulse-green": "pulse-green 2s ease-in-out infinite",
        "slide-up": "slide-up 0.3s ease-out",
        "fade-in": "fade-in 0.4s ease-out",
        "spin-slow": "spin 3s linear infinite",
      },
      keyframes: {
        "pulse-green": {
          "0%, 100%": { boxShadow: "0 0 5px rgba(0, 255, 136, 0.2)" },
          "50%": { boxShadow: "0 0 25px rgba(0, 255, 136, 0.5)" },
        },
        "slide-up": {
          from: { opacity: "0", transform: "translateY(20px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};
