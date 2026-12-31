import type { UnknownAction } from "@reduxjs/toolkit";
import type { PersistenceDescriptor } from "@/store/persistence";
import type { CanvasProject } from "./model";
import { canvasesActions } from "./slice";

/** Canvas projects are saved as an array. Large image data uses IndexedDB (v2 key). */
export const canvasesPersistence: PersistenceDescriptor = {
  keys: { domain: "canvases", legacyKey: "nanaven:v1:canvases", v2Key: "nanaven:v2:canvases" },
  pick: (state) => state.canvases,
  serialize: (state) => {
    const { byId, allIds } = state.canvases;
    return allIds.map((id) => byId[id]).filter(Boolean);
  },
  hydrate: (value): UnknownAction | null =>
    Array.isArray(value) ? canvasesActions.setCanvases(value as CanvasProject[]) : null,
};
