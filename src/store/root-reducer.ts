import { combineReducers } from "@reduxjs/toolkit";
import { appReducer } from "./app-slice";
import { toastsReducer } from "./toasts-slice";
import { sessionReducer } from "@/features/session";
import { profileAppearanceReducer, usersReducer } from "@/features/profile";
import { spaceThemeReducer } from "@/features/appearance";
import { collectionsReducer } from "@/features/collections";
import { picturesReducer } from "@/features/pictures";
import { canvasesReducer } from "@/features/canvas";
import { activityReducer } from "@/features/activity";
import { feedbackReducer } from "@/features/feedback";

export const rootReducer = combineReducers({
  app: appReducer,
  toasts: toastsReducer,
  session: sessionReducer,
  users: usersReducer,
  profileAppearance: profileAppearanceReducer,
  spaceTheme: spaceThemeReducer,
  collections: collectionsReducer,
  pictures: picturesReducer,
  canvases: canvasesReducer,
  activity: activityReducer,
  feedback: feedbackReducer,
});

export type RootState = ReturnType<typeof rootReducer>;
