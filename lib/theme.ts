/**
 * KaarYA web theme — mirrors mobile constants/Colors.ts
 * Canonical brand: yellow #FFE500, black #000000, white #FFFFFF
 */
export const KARYA_YELLOW = "#FFE500";
export const KARYA_BLACK = "#000000";
export const KARYA_WHITE = "#FFFFFF";
export const KARYA_CREAM = "#F5F3E8";
export const KARYA_INK = "#171811";

export const theme = {
  colors: {
    primary: KARYA_YELLOW,
    secondary: KARYA_BLACK,
    background: KARYA_YELLOW,
    surface: KARYA_WHITE,
    cream: KARYA_CREAM,
    ink: KARYA_INK,
    border: KARYA_BLACK,
    success: "#00C853",
    warning: "#FF9800",
    error: "#F44336",
  },
  borderWidth: { thin: 2, default: 3, thick: 4 },
  radius: { sm: 8, md: 16, lg: 24 },
  shadow: {
    hard: "4px 4px 0px 0px rgba(0,0,0,1)",
    hardSm: "2px 2px 0px 0px rgba(0,0,0,1)",
  },
} as const;
