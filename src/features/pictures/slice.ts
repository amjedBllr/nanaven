import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { normalize, type Normalized } from "@/store/normalized";
import { mockPictures } from "./data";
import type { Picture } from "./model";

export type PicturesSliceState = Normalized<Picture>;

const picturesSlice = createSlice({
  name: "pictures",
  initialState: normalize(mockPictures) as PicturesSliceState,
  reducers: {
    setPictures(state, action: PayloadAction<Picture[]>) {
      const next = normalize(action.payload);
      state.byId = next.byId;
      state.allIds = next.allIds;
    },
    addPicture(state, action: PayloadAction<Picture>) {
      const pic = action.payload;
      state.byId[pic.id] = pic;
      state.allIds.unshift(pic.id);
    },
    updatePicture(state, action: PayloadAction<{ id: string; patch: Partial<Picture> }>) {
      const { id, patch } = action.payload;
      const pic = state.byId[id];
      if (pic) state.byId[id] = { ...pic, ...patch };
    },
    removePicture(state, action: PayloadAction<string>) {
      const id = action.payload;
      if (!(id in state.byId)) return;
      delete state.byId[id];
      state.allIds = state.allIds.filter((x) => x !== id);
    },
    removePicturesOfCollection(state, action: PayloadAction<string>) {
      const collectionId = action.payload;
      const ids = state.allIds.filter((id) => state.byId[id]?.collectionId !== collectionId);
      const byId: Record<string, Picture> = {};
      for (const id of ids) byId[id] = state.byId[id];
      state.byId = byId;
      state.allIds = ids;
    },
    resetPictures() {
      return normalize(mockPictures);
    },
  },
});

export const picturesActions = picturesSlice.actions;
export const picturesReducer = picturesSlice.reducer;
