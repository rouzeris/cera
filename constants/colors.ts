const espresso = "#34221E";
const milkFoam = "#F3E8E2";
const roastedCoffee = "#704238";
const roseCopper = "#E0BCAA";

export const Colors = {
  light: {
    text: espresso,
    background: milkFoam,
    journalBackground: milkFoam,
    tint: roastedCoffee,
    onTint: milkFoam,
    tabIconDefault: "#71574F",
    tabIconSelected: roastedCoffee,
    card: "#EDDDD6",
    border: "#C9ABA0",
    error: "#EF4444",
    success: "#10B981",
    subtext: "#654A43",
  },
  dark: {
    text: milkFoam,
    background: espresso,
    journalBackground: "#211512",
    tint: roseCopper,
    onTint: espresso,
    tabIconDefault: "#C19F93",
    tabIconSelected: roseCopper,
    card: "#4A302A",
    border: "#785249",
    error: "#F87171",
    success: "#34D399",
    subtext: "#D7B7AB",
  },
};

export default Colors;
