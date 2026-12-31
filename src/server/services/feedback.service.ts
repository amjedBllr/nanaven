import { connectDb } from "@/server/lib/db";
import { badRequest } from "@/server/lib/errors";
import { optionalEnum, optionalText, requireText } from "@/server/lib/validate";
import { FeedbackModel, type FeedbackKind, type FeedbackRecord } from "@/server/models/feedback.model";
import { ProfileModel, type ProfileRecord } from "@/server/models/profile.model";
import { UserModel, type UserRecord } from "@/server/models/user.model";
import type { Doc } from "@/server/lib/serialize";
import { createNotification } from "./notification.service";

const KINDS = ["feature", "suggestion", "bug", "general"] as const;

const kindLabels: Record<FeedbackKind, string> = {
  feature: "feature request",
  suggestion: "suggestion",
  bug: "bug report",
  general: "feedback",
};

export interface FeedbackDTO {
  id: string;
  type: FeedbackKind;
  subject: string;
  description: string;
  attachment: string | null;
  createdAt: string;
}

/** Save one feedback note in the feedback collection. */
export async function createFeedback(
  userId: string,
  body: Record<string, unknown>,
  meta: { userAgent: string }
): Promise<FeedbackDTO> {
  await connectDb();
  const type = optionalEnum(body.type, "Type", KINDS) ?? "general";
  const subject = requireText(body.subject, "Subject", { min: 3, max: 120 });
  const description = requireText(body.description, "Description", { min: 10, max: 2000 });
  const rawAttachment = body.attachment;
  let attachment: string | null = null;
  if (typeof rawAttachment === "string" && rawAttachment) {
    if (!rawAttachment.startsWith("data:image/") && !/^https?:\/\//.test(rawAttachment)) {
      throw badRequest("The attachment must be an image.");
    }
    if (rawAttachment.length > 2_000_000) throw badRequest("The attachment is too large.");
    attachment = rawAttachment;
  }
  const page = optionalText(body.page, "Page", { max: 300 }) ?? "";

  const user = await UserModel.findById(userId).lean<Doc<UserRecord>>();
  const profile = await ProfileModel.findOne({ userId }).lean<ProfileRecord>();
  const now = new Date().toISOString();

  const record: FeedbackRecord = {
    userId,
    username: user?.username ?? "",
    displayName: profile?.name ?? "",
    type,
    subject,
    description,
    attachment,
    page,
    userAgent: meta.userAgent.slice(0, 400),
    status: "new",
    createdAt: now,
  };
  const doc = await FeedbackModel.create(record);

  await createNotification({
    recipientId: userId,
    type: "system",
    title: "Thanks for your note",
    body: `We received your ${kindLabels[type]} about “${subject}”.`,
    link: null,
  });

  return {
    id: String(doc._id),
    type,
    subject,
    description,
    attachment,
    createdAt: now,
  };
}
