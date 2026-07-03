/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        base: "#0B0E13",       // app background
        surface: "#131822",    // card / panel background
        elevated: "#1B222E",   // hovered / raised elements
        border: "#242C3A",
        muted: "#7C8797",
        ink: "#E7ECF3",        // primary text
        accept: "#3FDB8C",     // "git merge" green
        reject: "#FF6B6B",     // "git reset --hard" red
        match: "#F5C453",      // mutual-match amber
        link: "#6FA8FF",
      },
      fontFamily: {
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 20px 60px -20px rgba(0,0,0,0.6)",
      },
    },
  },
  plugins: [],
};
