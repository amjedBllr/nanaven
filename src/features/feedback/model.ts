export type FeedbackType = "feature" | "suggestion" | "bug" | "general";

export interface FeedbackRequest {
  id: string;
  type: FeedbackType;
  subject: string;
  description: string;
  attachment: string | null;
  createdAt: string;
}
