import { useMemo } from "react";
import type { UnknownAction } from "@reduxjs/toolkit";
import { useAppDispatch } from "@/store";
import { apiDelete, apiGet, apiPatch } from "@/shared/lib/api";
import { toastError } from "@/store/notify";
import { themePresets } from "./presets";
import { spaceThemeActions } from "./slice";
import type { SpaceTheme, ThemeMode } from "./model";

/**
 * Theme changes apply to the screen right away and are saved to the server
 * one request at a time. Only the newest pending change is sent next, so
 * quick color edits never arrive out of order.
 */
let pendingTheme: Partial<SpaceTheme> | null = null;
let flushing = false;

type PlainDispatch = (action: UnknownAction) => unknown;

function queueThemeSave(dispatch: PlainDispatch, patch: Partial<SpaceTheme>): void {
  pendingTheme = { ...(pendingTheme ?? {}), ...patch };
  if (flushing) return;
  flushing = true;
  void (async () => {
    try {
      while (pendingTheme) {
        const body = pendingTheme;
        pendingTheme = null;
        try {
          await apiPatch<SpaceTheme>("/space", body);
        } catch (error) {
          pendingTheme = null;
          toastError(dispatch, error, "Could not save your theme.");
          try {
            const theme = await apiGet<SpaceTheme>("/space");
            dispatch(spaceThemeActions.hydrateSpaceTheme(theme));
          } catch {
            // Keep the current theme when it cannot be reloaded.
          }
        }
      }
    } finally {
      flushing = false;
    }
  })();
}

export function useAppearanceActions() {
  const dispatch = useAppDispatch();
  return useMemo(
    () => ({
      updateSpaceTheme: (patch: Partial<SpaceTheme>) => {
        dispatch(spaceThemeActions.updateSpaceTheme(patch));
        queueThemeSave(dispatch, patch);
      },
      applyThemePreset: (presetId: string) => {
        if (!themePresets.some((p) => p.id === presetId)) return;
        dispatch(spaceThemeActions.applyThemePreset(presetId));
        queueThemeSave(dispatch, { preset: presetId });
      },
      resetSpaceTheme: async () => {
        try {
          const theme = await apiDelete<SpaceTheme>("/space");
          dispatch(spaceThemeActions.hydrateSpaceTheme(theme));
          return true;
        } catch (error) {
          toastError(dispatch, error, "Could not reset the theme.");
          return false;
        }
      },
      setThemeMode: (mode: ThemeMode) => {
        dispatch(spaceThemeActions.setThemeMode(mode));
        queueThemeSave(dispatch, { mode });
      },
    }),
    [dispatch]
  );
}
