/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bebas Neue"', "Impact", "sans-serif"],
        body: ['"Urbanist"', "Inter", "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "monospace"],
      },
      colors: {
        "smoke-bg": "#05040a",
        "smoke-panel": "rgba(15,23,42,0.82)",
        "smoke-electric": "#7c3aed",
        "smoke-rose": "#f43f5e",
        "smoke-gold": "#facc15",
        "smoke-ink": "#0f172a",
      },
      boxShadow: {
        "neon-rose": "0 0 25px rgba(244,63,94,0.45)",
        "neon-grape": "0 0 28px rgba(124,58,237,0.55)",
      },
      backgroundImage: {
        "studio-grid":
          "radial-gradient(ellipse at top, rgba(124,58,237,0.38), transparent 55%), radial-gradient(ellipse at bottom, rgba(244,63,94,0.28), transparent 45%), linear-gradient(140deg, #05040a 0%, #0f172a 55%, #111827 100%)",
      },
    },
  },
  plugins: [],
};



