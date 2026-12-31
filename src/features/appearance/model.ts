export type ThemeMode = "light" | "dark" | "system";

export interface ThemePalette {
  bg: string;
  bgSoft: string;
  surface: string;
  surface2: string;
  ink: string;
  inkSoft: string;
  primary: string;
  primaryInk: string;
  accent: string;
  line: string;
  nav: string;
  hover: string;
}

export interface SpaceTheme {
  mode: ThemeMode;
  preset: string;
  light: ThemePalette;
  dark: ThemePalette;
}
