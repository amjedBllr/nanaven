import { Schema, model, models, type Model } from "mongoose";

/** Login credentials only. Public profile data lives in the Profile model. */
export interface UserRecord {
  username: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
  /** Access summary for future security review. Never exposed through public responses. */
  lastLoginIp?: string | null;
  lastLoginAt?: string | null;
  lastLoginUserAgent?: string | null;
  lastActivityIp?: string | null;
  lastActivityAt?: string | null;
  lastActivityUserAgent?: string | null;
}

const userSchema = new Schema<UserRecord>(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
    lastLoginIp: { type: String, default: null },
    lastLoginAt: { type: String, default: null },
    lastLoginUserAgent: { type: String, default: null },
    lastActivityIp: { type: String, default: null },
    lastActivityAt: { type: String, default: null },
    lastActivityUserAgent: { type: String, default: null },
  },
  { versionKey: false, collection: "users" }
);

export const UserModel: Model<UserRecord> =
  (models.User as Model<UserRecord> | undefined) ?? model<UserRecord>("User", userSchema);
