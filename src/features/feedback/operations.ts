import { useMemo } from "react";
import { useAppDispatch, type AppThunk } from "@/store";
import { uid } from "@/shared/lib/utils";
import type { FeedbackRequest } from "./model";
import { feedbackActions } from "./slice";

export const submitFeedbackThunk =
  (input: Omit<FeedbackRequest, "id" | "createdAt">): AppThunk<FeedbackRequest> =>
  (dispatch) => {
    const item: FeedbackRequest = { ...input, id: uid("fb"), createdAt: new Date().toISOString() };
    dispatch(feedbackActions.addFeedback(item));
    return item;
  };

export function useFeedbackActions() {
  const dispatch = useAppDispatch();
  return useMemo(
    () => ({
      submitFeedback: (input: Omit<FeedbackRequest, "id" | "createdAt">) => dispatch(submitFeedbackThunk(input)),
    }),
    [dispatch]
  );
}
