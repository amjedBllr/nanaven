import { Schema, model, models, type Model } from "mongoose";

export type AccessEventType = "login" | "activity";

/**
 * One historical login or usage event. This is security data: it is never
 * exposed through public profile responses or ordinary API responses.
 * `expiresAt` lets MongoDB remove old records after the retention period.
 */
export interface AccessEventRecord {
  userId: string;
  sessionId: string | null;
  event: AccessEventType;
  ip: string | null;
  userAgent: string | null;
  browser: string | null;
  os: string | null;
  device: string | null;
  createdAt: string;
  expiresAt: Date;
}

const accessEventSchema = new Schema<AccessEventRecord>(
  {
    userId: { type: String, required: true, index: true },
    sessionId: { type: String, default: null, index: true },
    event: { type: String, enum: ["login", "activity"], required: true },
    ip: { type: String, default: null, index: true },
    userAgent: { type: String, default: null },
    browser: { type: String, default: null },
    os: { type: String, default: null },
    device: { type: String, default: null },
    createdAt: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false, collection: "access_events" }
);

accessEventSchema.index({ userId: 1, createdAt: -1 });
accessEventSchema.index({ userId: 1, ip: 1, createdAt: -1 });
accessEventSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AccessEventModel: Model<AccessEventRecord> =
  (models.AccessEvent as Model<AccessEventRecord> | undefined) ??
  model<AccessEventRecord>("AccessEvent", accessEventSchema);
