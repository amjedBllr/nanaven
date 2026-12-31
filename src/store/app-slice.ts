import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface AppSliceState {
  hydrated: boolean;
  storageError: string | null;
}

const appSlice = createSlice({
  name: "app",
  initialState: { hydrated: false, storageError: null } as AppSliceState,
  reducers: {
    setHydrated(state, action: PayloadAction<boolean>) {
      state.hydrated = action.payload;
    },
    setStorageError(state, action: PayloadAction<string | null>) {
      state.storageError = action.payload;
    },
  },
});

export const appActions = appSlice.actions;
export const appReducer = appSlice.reducer;

export const selectHydrated = (s: { app: AppSliceState }) => s.app.hydrated;
export const selectStorageError = (s: { app: AppSliceState }) => s.app.storageError;
