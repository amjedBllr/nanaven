import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { demoSessionProvider } from "./demo-session";

export interface SessionState {
  userId: string;
}

const initialState: SessionState = {
  userId: demoSessionProvider.getCurrentUserId(),
};

const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    setSessionUserId(state, action: PayloadAction<string>) {
      state.userId = action.payload;
    },
  },
});

export const sessionActions = sessionSlice.actions;
export const sessionReducer = sessionSlice.reducer;
