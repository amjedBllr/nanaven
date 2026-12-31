import { useMemo } from "react";
import { apiPost } from "@/shared/lib/api";
import { useAppDispatch, type AppThunk } from "@/store";
import { feedbackActions } from "./slice";
import type { FeedbackRequest } from "./model";

export interface SubmitFeedbackInput {
  type: FeedbackRequest["type"];
  subject: string;
  description: string;
  attachment: string | null;
}

/**
 * Send one feedback note to the server. It is stored in the feedback
 * collection in the database. Throws when the request fails.
 */
export const submitFeedbackThunk =
  (input: SubmitFeedbackInput): AppThunk<Promise<FeedbackRequest>> =>
  async (dispatch) => {
    const page = typeof window !== "undefined" ? window.location.pathname : "";
    const saved = await apiPost<FeedbackRequest>("/feedback", { ...input, page });
    dispatch(feedbackActions.addFeedback(saved));
    return saved;
  };

export function useFeedbackActions() {
  const dispatch = useAppDispatch();
  return useMemo(
    () => ({
      submitFeedback: (input: SubmitFeedbackInput) => dispatch(submitFeedbackThunk(input)),
    }),
    [dispatch]
  );
}
