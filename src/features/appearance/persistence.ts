import type { UnknownAction } from "@reduxjs/toolkit";
import type { PersistenceDescriptor } from "@/store/persistence";
import type { SpaceTheme } from "./model";
import { spaceThemeActions } from "./slice";

/** Space theme stays in the v1 localStorage key. */
export const spaceThemePersistence: PersistenceDescriptor = {
  keys: { domain: "theme", legacyKey: "nanaven:v1:space-theme" },
  pick: (state) => state.spaceTheme,
  serialize: (state) => state.spaceTheme,
  hydrate: (value): UnknownAction | null =>
    value != null ? spaceThemeActions.hydrateSpaceTheme(value as Partial<SpaceTheme>) : null,
};
