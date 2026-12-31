import type { UnknownAction } from "@reduxjs/toolkit";
import type { PersistenceDescriptor } from "@/store/persistence";
import type { Picture } from "./model";
import { selectPictures } from "./selectors";
import { picturesActions } from "./slice";

/** Pictures are saved as an array. Large image data uses IndexedDB (v2 key). */
export const picturesPersistence: PersistenceDescriptor = {
  keys: { domain: "pictures", legacyKey: "nanaven:v1:pictures", v2Key: "nanaven:v2:pictures" },
  pick: (state) => state.pictures,
  serialize: (state) => selectPictures(state),
  hydrate: (value): UnknownAction | null =>
    Array.isArray(value) ? picturesActions.setPictures(value as Picture[]) : null,
};
