import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { defaultSpaceTheme, themePresets } from "./presets";
import type { SpaceTheme, ThemeMode } from "./model";

function baseTheme(): SpaceTheme {
  return { ...defaultSpaceTheme, light: { ...defaultSpaceTheme.light }, dark: { ...defaultSpaceTheme.dark } };
}

const spaceThemeSlice = createSlice({
  name: "spaceTheme",
  initialState: baseTheme(),
  reducers: {
    hydrateSpaceTheme(state, action: PayloadAction<Partial<SpaceTheme> | null>) {
      const saved = action.payload;
      if (!saved) return baseTheme();
      return {
        mode: saved.mode ?? "light",
        preset: saved.preset ?? "parchment",
        light: { ...defaultSpaceTheme.light, ...(saved.light ?? {}) },
        dark: { ...defaultSpaceTheme.dark, ...(saved.dark ?? {}) },
      };
    },
    updateSpaceTheme(state, action: PayloadAction<Partial<SpaceTheme>>) {
      return { ...state, ...action.payload };
    },
    setThemeMode(state, action: PayloadAction<ThemeMode>) {
      return { ...state, mode: action.payload };
    },
    applyThemePreset(state, action: PayloadAction<string>) {
      const preset = themePresets.find((p) => p.id === action.payload);
      if (!preset) return state;
      return { ...state, preset: preset.id, light: { ...preset.light }, dark: { ...preset.dark } };
    },
    resetSpaceTheme() {
      return baseTheme();
    },
  },
});

export const spaceThemeActions = spaceThemeSlice.actions;
export const spaceThemeReducer = spaceThemeSlice.reducer;
