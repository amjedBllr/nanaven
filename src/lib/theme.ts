import type { SpaceTheme, ThemePalette } from "./types";

export const defaultLight: ThemePalette = {
  bg: "#f4ece0",
  bgSoft: "#efe5d6",
  surface: "#fbf6ee",
  surface2: "#f6eee2",
  ink: "#43372c",
  inkSoft: "#857564",
  primary: "#b0764f",
  primaryInk: "#fff8ef",
  accent: "#c98f6b",
  line: "#e2d5c2",
  nav: "#fbf6ee",
  hover: "#efe3d2",
};

export const defaultDark: ThemePalette = {
  bg: "#211d1a",
  bgSoft: "#282320",
  surface: "#2e2824",
  surface2: "#37302b",
  ink: "#f1e8dc",
  inkSoft: "#b0a294",
  primary: "#d39a72",
  primaryInk: "#2a1e15",
  accent: "#e0b08d",
  line: "#443a33",
  nav: "#282320",
  hover: "#3b332d",
};

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  light: ThemePalette;
  dark: ThemePalette;
}

export const themePresets: ThemePreset[] = [
  {
    id: "parchment",
    name: "Parchment",
    description: "Warm cream and soft clay",
    light: defaultLight,
    dark: defaultDark,
  },
  {
    id: "linen",
    name: "Linen",
    description: "Neutral oatmeal and muted sage",
    light: {
      bg: "#eeede6", bgSoft: "#e6e5dc", surface: "#f9f8f2", surface2: "#f1f0e8",
      ink: "#3a3a32", inkSoft: "#79796d", primary: "#7c8a6b", primaryInk: "#fbfdf7",
      accent: "#a3b18a", line: "#dcdacf", nav: "#f9f8f2", hover: "#e9e7dc",
    },
    dark: {
      bg: "#1d1f1c", bgSoft: "#232622", surface: "#2a2d29", surface2: "#333732",
      ink: "#e8e9e0", inkSoft: "#a2a79a", primary: "#9db089", primaryInk: "#181d14",
      accent: "#b7c9a3", line: "#3e433c", nav: "#232622", hover: "#353a34",
    },
  },
  {
    id: "rosewater",
    name: "Rosewater",
    description: "Blush, dusty rose and soft ivory",
    light: {
      bg: "#f6eae8", bgSoft: "#f0dfdc", surface: "#fdf7f6", surface2: "#f8eeec",
      ink: "#4a3537", inkSoft: "#8d7377", primary: "#b56b78", primaryInk: "#fff7f8",
      accent: "#d9969f", line: "#e8d2d0", nav: "#fdf7f6", hover: "#f2e1df",
    },
    dark: {
      bg: "#221a1c", bgSoft: "#2a2022", surface: "#312629", surface2: "#3b2e31",
      ink: "#f2e5e7", inkSoft: "#b79fa3", primary: "#d68b97", primaryInk: "#2b1218",
      accent: "#e8a6b0", line: "#49373b", nav: "#2a2022", hover: "#403034",
    },
  },
  {
    id: "dusk",
    name: "Dusk",
    description: "Cool slate and soft lavender",
    light: {
      bg: "#ecebf1", bgSoft: "#e3e1ea", surface: "#f9f8fc", surface2: "#f0eff6",
      ink: "#37364a", inkSoft: "#7b7993", primary: "#7a6fa8", primaryInk: "#fbfaff",
      accent: "#a79bd1", line: "#d9d6e4", nav: "#f9f8fc", hover: "#e8e5f1",
    },
    dark: {
      bg: "#1b1a22", bgSoft: "#22212b", surface: "#2a2835", surface2: "#34313f",
      ink: "#eae8f4", inkSoft: "#a7a3bd", primary: "#a99cdb", primaryInk: "#1d1830",
      accent: "#c0b4ea", line: "#403c50", nav: "#22212b", hover: "#383449",
    },
  },
  {
    id: "midnight",
    name: "Midnight",
    description: "Deep espresso and soft gold",
    light: {
      bg: "#f0e9dd", bgSoft: "#e8dfd0", surface: "#faf5ec", surface2: "#f4ecdf",
      ink: "#3d3125", inkSoft: "#87755f", primary: "#9c6b3a", primaryInk: "#fff9ef",
      accent: "#c9a25f", line: "#e0d2bb", nav: "#faf5ec", hover: "#ede1cf",
    },
    dark: {
      bg: "#181513", bgSoft: "#1f1b18", surface: "#26211d", surface2: "#302923",
      ink: "#f0e3d2", inkSoft: "#a89683", primary: "#d4a56a", primaryInk: "#241708",
      accent: "#e8c48d", line: "#3d342c", nav: "#1f1b18", hover: "#342c25",
    },
  },
];

export const defaultSpaceTheme: SpaceTheme = {
  mode: "light",
  preset: "parchment",
  light: { ...defaultLight },
  dark: { ...defaultDark },
};

export const paletteSwatches: Array<{ key: keyof ThemePalette; label: string }> = [
  { key: "bg", label: "Main background" },
  { key: "bgSoft", label: "Secondary background" },
  { key: "surface", label: "Card surfaces" },
  { key: "surface2", label: "Muted surfaces" },
  { key: "ink", label: "Primary text" },
  { key: "inkSoft", label: "Secondary text" },
  { key: "primary", label: "Primary color" },
  { key: "primaryInk", label: "Text on primary" },
  { key: "accent", label: "Accent color" },
  { key: "line", label: "Borders" },
  { key: "nav", label: "Navigation" },
  { key: "hover", label: "Interactive states" },
];
