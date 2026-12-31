import { Schema, model, models, type Model } from "mongoose";
import type { SpaceTheme } from "@/features/appearance/model";

/** App-wide look and feel for one user (theme mode, preset, palettes). */
export interface SpaceRecord extends SpaceTheme {
  userId: string;
  createdAt: string;
  updatedAt: string;
}

const spaceSchema = new Schema<SpaceRecord>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    mode: { type: String, enum: ["light", "dark", "system"], required: true },
    preset: { type: String, required: true },
    light: { type: Schema.Types.Mixed, required: true },
    dark: { type: Schema.Types.Mixed, required: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false, collection: "spaces" }
);

export const SpaceModel: Model<SpaceRecord> =
  (models.Space as Model<SpaceRecord> | undefined) ?? model<SpaceRecord>("Space", spaceSchema);
