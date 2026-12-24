const espresso = "#160F0D";
const milkFoam = "#F3E8E2";
// Nearest 8-bit sRGB value for the primary token oklch(55% .21 17).
const primary = "#CF1743";

export const Colors = {
  light: {
    text: espresso,
    background: milkFoam,
    journalBackground: milkFoam,
    primary,
    onPrimary: "#FFFFFF",
    tint: "#704238",
    onTint: milkFoam,
    neutral: "#605B58",
    tabIconSelected: "#88502D",
    card: "#EDE0DA",
    navSurface: "#F1E5DF",
    bloom: "#F7EFEB",
    mutedAccent: "#A25C42",
    border: "#B99B90",
    error: "#EF4444",
    success: "#10B981",
    subtext: "#654A43",
  },
  dark: {
    text: milkFoam,
    background: "#100A08",
    journalBackground: "#100A08",
    primary,
    onPrimary: "#FFFFFF",
    tint: "#DFA88D",
    onTint: espresso,
    neutral: "#D6CFCA",
    tabIconSelected: "#DDA272",
    card: "#2A1D19",
    navSurface: "#30221E",
    bloom: "#291813",
    mutedAccent: "#C89462",
    border: "#78574C",
    error: "#F87171",
    success: "#34D399",
    subtext: "#CDB1A5",
  },
};

export default Colors;
