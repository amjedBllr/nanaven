"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Provider } from "react-redux";
import { hexToRgb } from "../utils";
import {
  createIndexedDbBackend,
  loadAllDomains,
  subscribePersistence,
} from "../persistence";
import { makeStore, useAppSelector, useAppDispatch, type AppStore } from "./index";
import {
  activityActions,
  appActions,
  canvasesActions,
  collectionsActions,
  feedbackActions,
  picturesActions,
  profileAppearanceActions,
  spaceThemeActions,
  usersActions,
} from "./slices";
import { selectSpaceTheme } from "./selectors";

/** Applies the Space theme CSS variables. */
function ThemeEffect() {
  const spaceTheme = useAppSelector(selectSpaceTheme);
  const [systemDark, setSystemDark] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const effective: "light" | "dark" =
      spaceTheme.mode === "system" ? (systemDark ? "dark" : "light") : spaceTheme.mode;
    const pal = effective === "dark" ? spaceTheme.dark : spaceTheme.light;
    const root = document.documentElement;
    const t = (hex: string) => hexToRgb(hex).join(" ");
    const vars: Record<string, string> = {
      "--bg": t(pal.bg),
      "--bg-soft": t(pal.bgSoft),
      "--surface": t(pal.surface),
      "--surface-2": t(pal.surface2),
      "--ink": t(pal.ink),
      "--ink-soft": t(pal.inkSoft),
      "--primary": t(pal.primary),
      "--primary-ink": t(pal.primaryInk),
      "--accent": t(pal.accent),
      "--line": t(pal.line),
      "--nav": t(pal.nav),
      "--hover": t(pal.hover),
      "--danger": t(effective === "dark" ? "#e08a7a" : "#b5523f"),
      "--shadow": effective === "dark" ? "0 0 0" : "90 60 30",
    };
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
    root.dataset.theme = effective;
    root.style.colorScheme = effective;
  }, [spaceTheme, systemDark]);

  return null;
}

/** Loads saved data once, then starts saving changed domains. */
function StoreHydrator({ store }: { store: AppStore }) {
  const dispatch = useAppDispatch();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const backend = createIndexedDbBackend();
    let stopPersistence: (() => void) | null = null;
    let alive = true;

    void (async () => {
      let ls: Storage | null = null;
      try {
        ls = window.localStorage;
      } catch {
        ls = null;
      }
      if (!ls) {
        dispatch(appActions.setHydrated(true));
        return;
      }
      const data = await loadAllDomains(backend, ls);
      if (!alive) return;
      if (data.theme) dispatch(spaceThemeActions.hydrateSpaceTheme(data.theme));
      if (data.profile) dispatch(usersActions.hydrateUsers(data.profile));
      if (data.profileAppearance) dispatch(profileAppearanceActions.hydrateProfileAppearance(data.profileAppearance));
      if (data.collections) dispatch(collectionsActions.setCollections(data.collections));
      if (data.pictures) dispatch(picturesActions.setPictures(data.pictures));
      if (data.canvases) dispatch(canvasesActions.setCanvases(data.canvases));
      if (data.activity) dispatch(activityActions.setActivity(data.activity));
      if (data.feedback) dispatch(feedbackActions.setFeedback(data.feedback));
      if (data.errors.length) dispatch(appActions.setStorageError(data.errors[0]));
      dispatch(appActions.setHydrated(true));
      stopPersistence = subscribePersistence(store, { backend, ls });
    })();

    return () => {
      alive = false;
      stopPersistence?.();
    };
  }, [dispatch, store]);

  return null;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState<AppStore>(() => makeStore());
  const value = useMemo(() => ({ store }), [store]);
  return (
    <Provider store={value.store}>
      <StoreHydrator store={value.store} />
      <ThemeEffect />
      {children}
    </Provider>
  );
}
