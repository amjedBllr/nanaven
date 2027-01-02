"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Provider } from "react-redux";
import { appActions } from "./app-slice";
import { makeStore, type AppStore } from "./index";
import { hydrateWorkspace } from "./hydrate";
import { apiErrorMessage } from "@/shared/lib/api";
import { ThemeEffect } from "@/features/appearance/components/theme-effect";
import { defaultSpaceTheme } from "@/features/appearance/presets";
import type { SpaceTheme } from "@/features/appearance/model";

const PUBLIC_PATHS = ["/", "/login", "/signup"];
const THEME_STORAGE_KEY = "nanaven:v1:space-theme";

/** Read the saved theme before React works, so the first paint is already correct. */
function readSavedTheme(): SpaceTheme | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return undefined;
    const saved = JSON.parse(raw) as Partial<SpaceTheme>;
    return {
      mode: saved.mode ?? defaultSpaceTheme.mode,
      preset: saved.preset ?? defaultSpaceTheme.preset,
      light: { ...defaultSpaceTheme.light, ...(saved.light ?? {}) },
      dark: { ...defaultSpaceTheme.dark, ...(saved.dark ?? {}) },
    };
  } catch {
    return undefined;
  }
}

/** Loads the signed-in workspace once from the API. */
function StoreHydrator({ store }: { store: AppStore }) {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    // Public pages do not need workspace data; skip the request for a faster start.
    if (PUBLIC_PATHS.includes(window.location.pathname)) {
      store.dispatch(appActions.setHydrated(true));
      return;
    }

    let alive = true;
    void (async () => {
      try {
        const result = await hydrateWorkspace(store);
        if (!alive) return;
        if (result === "unauthenticated" && !PUBLIC_PATHS.includes(window.location.pathname)) {
          window.location.replace("/login");
          return;
        }
        store.dispatch(appActions.setHydrated(true));
      } catch (error) {
        if (!alive) return;
        store.dispatch(appActions.setHydrated(true));
        store.dispatch(
          appActions.setStorageError(apiErrorMessage(error, "Could not load your data. Reload the page to try again."))
        );
      }
    })();

    return () => {
      alive = false;
    };
  }, [store]);

  return null;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState<AppStore>(() => {
    const spaceTheme = readSavedTheme();
    return makeStore(spaceTheme ? { spaceTheme } : undefined);
  });
  const value = useMemo(() => ({ store }), [store]);
  return (
    <Provider store={value.store}>
      <StoreHydrator store={value.store} />
      <ThemeEffect />
      {children}
    </Provider>
  );
}
