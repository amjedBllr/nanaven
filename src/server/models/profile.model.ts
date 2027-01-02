import { Schema, model, models, type Model } from "mongoose";
import type { ProfileAppearance } from "@/features/profile/model";

/** Public profile data and the profile page theme. One profile per user. */
export interface ProfileRecord {
  userId: string;
  name: string;
  bio: string;
  avatar: string | null;
  avatarPublicId: string | null;
  avatarColor: string;
  cover: string | null;
  coverPublicId: string | null;
  pronouns: string;
  location: string;
  joinedAt: string;
  appearance: ProfileAppearance;
  createdAt: string;
  updatedAt: string;
}

const profileSchema = new Schema<ProfileRecord>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    bio: { type: String, default: "" },
    avatar: { type: String, default: null },
    avatarPublicId: { type: String, default: null },
    avatarColor: { type: String, default: "#d9b18f" },
    cover: { type: String, default: null },
    coverPublicId: { type: String, default: null },
    pronouns: { type: String, default: "" },
    location: { type: String, default: "" },
    joinedAt: { type: String, required: true },
    appearance: { type: Schema.Types.Mixed, default: {} },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false, collection: "profiles" }
);

export const ProfileModel: Model<ProfileRecord> =
  (models.Profile as Model<ProfileRecord> | undefined) ?? model<ProfileRecord>("Profile", profileSchema);
