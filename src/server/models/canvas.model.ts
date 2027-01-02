import { Schema, model, models, type Model } from "mongoose";
import type { CanvasProject } from "@/features/canvas/model";

/** One canvas project. Elements stay inside the project document. */
export type CanvasRecord = Omit<CanvasProject, "id">;

const memberSchema = new Schema(
  {
    userId: { type: String, required: true },
    role: { type: String, enum: ["owner", "editor", "viewer"], required: true },
    joinedAt: { type: String, required: true },
  },
  { _id: false }
);

const invitationSchema = new Schema(
  {
    id: { type: String, required: true },
    userId: { type: String, required: true },
    status: { type: String, enum: ["pending", "accepted", "declined"], required: true },
    invitedAt: { type: String, required: true },
    invitedBy: { type: String, required: true },
  },
  { _id: false }
);

const canvasSchema = new Schema<CanvasRecord>(
  {
    name: { type: String, required: true, trim: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    background: { type: String, required: true },
    backgroundImage: { type: String, default: null },
    backgroundImagePublicId: { type: String, default: null },
    elements: { type: Schema.Types.Mixed, default: [] },
    ownerId: { type: String, required: true, index: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
    thumbnail: { type: String, default: null },
    members: { type: [memberSchema], default: [] },
    invitations: { type: [invitationSchema], default: [] },
    privacy: { type: String, enum: ["private", "shared", "public"], default: "private" },
    permissions: { type: Schema.Types.Mixed, required: true },
  },
  { versionKey: false, collection: "canvases" }
);

canvasSchema.index({ "members.userId": 1 });

export const CanvasModel: Model<CanvasRecord> =
  (models.Canvas as Model<CanvasRecord> | undefined) ?? model<CanvasRecord>("Canvas", canvasSchema);
