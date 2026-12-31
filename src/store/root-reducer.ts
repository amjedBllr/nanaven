import { combineReducers } from "@reduxjs/toolkit";
import { appReducer } from "./app-slice";
import { toastsReducer } from "./toasts-slice";
import { sessionReducer } from "@/features/session/slice";
import { profileAppearanceReducer, usersReducer } from "@/features/profile/slice";
import { spaceThemeReducer } from "@/features/appearance/slice";
import { collectionsReducer } from "@/features/collections/slice";
import { picturesReducer } from "@/features/pictures/slice";
import { canvasesReducer } from "@/features/canvas/slice";
import { activityReducer } from "@/features/activity/slice";
import { feedbackReducer } from "@/features/feedback/slice";
import { notificationsReducer } from "@/features/notifications/slice";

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
  notifications: notificationsReducer,
});

export type RootState = ReturnType<typeof rootReducer>;
