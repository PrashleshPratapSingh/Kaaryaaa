import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        karya: {
          yellow: "#FFE500",
          black: "#000000",
          white: "#FFFFFF",
          cream: "#F5F3E8",
          ink: "#171811",
        },
        primary: "#FFE500",
      },
      borderWidth: {
        "3": "3px",
        "4": "4px",
      },
      boxShadow: {
        hard: "4px 4px 0px 0px rgba(0,0,0,1)",
        "hard-sm": "2px 2px 0px 0px rgba(0,0,0,1)",
      },
      borderRadius: {
        karya: "16px",
        "karya-lg": "24px",
      },
      fontFamily: {
        grotesk: ["Space Grotesk", "system-ui", "sans-serif"],
        inter: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
