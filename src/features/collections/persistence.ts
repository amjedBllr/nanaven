import type { UnknownAction } from "@reduxjs/toolkit";
import type { PersistenceDescriptor } from "@/store/persistence";
import { mockCollections } from "./data";
import type { Collection } from "./model";
import { selectCollections } from "./selectors";
import { collectionsActions } from "./slice";

/** Collections are saved as an array. Large image data uses IndexedDB (v2 key). */
export const collectionsPersistence: PersistenceDescriptor = {
  keys: { domain: "collections", legacyKey: "nanaven:v1:collections", v2Key: "nanaven:v2:collections" },
  pick: (state) => state.collections,
  serialize: (state) => selectCollections(state),
  hydrate: (value): UnknownAction | null => {
    if (!Array.isArray(value) || value.length === 0) return null;
    const cols = (value as Collection[]).map((x) => ({
      ...x,
      appearance: { ...mockCollections[0].appearance, ...x.appearance },
    }));
    return collectionsActions.setCollections(cols);
  },
};
