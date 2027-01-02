import { Schema, model, models, type Model } from "mongoose";
import type { Collection } from "@/features/collections/model";

/** A picture collection. Images are separate documents linked by collectionId. */
export type CollectionRecord = Omit<Collection, "id">;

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

const collectionSchema = new Schema<CollectionRecord>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    cover: { type: String, default: null },
    coverPublicId: { type: String, default: null },
    coverColor: { type: String, default: "#c9a27e" },
    ownerId: { type: String, required: true, index: true },
    members: { type: [memberSchema], default: [] },
    invitations: { type: [invitationSchema], default: [] },
    // Image ids in newest-first order. Kept in sync when images are added or removed.
    pictureIds: { type: [String], default: [] },
    privacy: { type: String, enum: ["private", "shared", "public"], default: "private" },
    archived: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
    lastAccessedAt: { type: String, required: true },
    // Per-collection theme is pulled with the collection every time it opens.
    appearance: { type: Schema.Types.Mixed, required: true },
    permissions: { type: Schema.Types.Mixed, required: true },
  },
  { versionKey: false, collection: "collections" }
);

collectionSchema.index({ "members.userId": 1 });

export const CollectionModel: Model<CollectionRecord> =
  (models.Collection as Model<CollectionRecord> | undefined) ??
  model<CollectionRecord>("Collection", collectionSchema);
