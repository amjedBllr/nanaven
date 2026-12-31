import type { UnknownAction } from "@reduxjs/toolkit";
import type { PersistenceDescriptor } from "@/store/persistence";
import type { FeedbackRequest } from "./model";
import { feedbackActions } from "./slice";

export const feedbackPersistence: PersistenceDescriptor = {
  keys: { domain: "feedback", legacyKey: "nanaven:v1:feedback" },
  pick: (state) => state.feedback,
  serialize: (state) => state.feedback,
  hydrate: (value): UnknownAction | null =>
    Array.isArray(value) ? feedbackActions.setFeedback(value as FeedbackRequest[]) : null,
};
