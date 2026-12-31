import { Schema, model, models, type Model } from "mongoose";

export type FeedbackKind = "feature" | "suggestion" | "bug" | "general";

/** One feedback note written from the feedback button. */
export interface FeedbackRecord {
  userId: string;
  username: string;
  displayName: string;
  type: FeedbackKind;
  subject: string;
  description: string;
  /** Compressed image data URL sent with the note, or null. */
  attachment: string | null;
  /** App path the note was written from. */
  page: string;
  userAgent: string;
  status: "new" | "read" | "closed";
  createdAt: string;
}

const feedbackSchema = new Schema<FeedbackRecord>(
  {
    userId: { type: String, required: true, index: true },
    username: { type: String, required: true },
    displayName: { type: String, default: "" },
    type: { type: String, enum: ["feature", "suggestion", "bug", "general"], required: true },
    subject: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    attachment: { type: String, default: null },
    page: { type: String, default: "" },
    userAgent: { type: String, default: "" },
    status: { type: String, enum: ["new", "read", "closed"], default: "new" },
    createdAt: { type: String, required: true },
  },
  { versionKey: false, collection: "feedback" }
);

feedbackSchema.index({ createdAt: -1 });

export const FeedbackModel: Model<FeedbackRecord> =
  (models.Feedback as Model<FeedbackRecord> | undefined) ?? model<FeedbackRecord>("Feedback", feedbackSchema);
