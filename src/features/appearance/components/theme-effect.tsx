"use client";

import { useEffect, useState } from "react";
import { hexToRgb } from "@/shared/lib/utils";
import { useAppSelector } from "@/store";
import { selectSpaceTheme } from "../selectors";

const THEME_STORAGE_KEY = "nanaven:v1:space-theme";

function initialSystemDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/**
 * Applies the Space theme CSS variables. The saved theme is also written to
 * localStorage so the small inline script in the root layout can paint the
 * correct colors before the first frame on the next launch.
 */
export function ThemeEffect() {
  const spaceTheme = useAppSelector(selectSpaceTheme);
  const [systemDark, setSystemDark] = useState(initialSystemDark);

  useEffect(() => {
    if (!window.matchMedia) return;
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

    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(spaceTheme));
    } catch {
      // The theme still works on screen when local storage is unavailable.
    }
  }, [spaceTheme, systemDark]);

  return null;
}
