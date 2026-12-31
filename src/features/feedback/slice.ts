import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { FeedbackRequest } from "./model";

const feedbackSlice = createSlice({
  name: "feedback",
  initialState: [] as FeedbackRequest[],
  reducers: {
    setFeedback(_state, action: PayloadAction<FeedbackRequest[]>) {
      return action.payload;
    },
    addFeedback(state, action: PayloadAction<FeedbackRequest>) {
      state.unshift(action.payload);
    },
    resetFeedback() {
      return [];
    },
  },
});

export const feedbackActions = feedbackSlice.actions;
export const feedbackReducer = feedbackSlice.reducer;
