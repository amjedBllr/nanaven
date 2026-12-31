import type { RootState } from "@/store/root-reducer";

export const selectFeedback = (s: RootState) => s.feedback;
