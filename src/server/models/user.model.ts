import { Schema, model, models, type Model } from "mongoose";

/** Login credentials only. Public profile data lives in the Profile model. */
export interface UserRecord {
  username: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

const userSchema = new Schema<UserRecord>(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false, collection: "users" }
);

export const UserModel: Model<UserRecord> =
  (models.User as Model<UserRecord> | undefined) ?? model<UserRecord>("User", userSchema);
