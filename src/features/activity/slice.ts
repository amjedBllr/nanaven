import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { mockActivity } from "./data";
import type { ActivityItem } from "./model";

const activitySlice = createSlice({
  name: "activity",
  initialState: mockActivity as ActivityItem[],
  reducers: {
    setActivity(_state, action: PayloadAction<ActivityItem[]>) {
      return action.payload;
    },
    addActivity(state, action: PayloadAction<ActivityItem>) {
      state.unshift(action.payload);
    },
    resetActivity() {
      return mockActivity;
    },
  },
});

export const activityActions = activitySlice.actions;
export const activityReducer = activitySlice.reducer;
