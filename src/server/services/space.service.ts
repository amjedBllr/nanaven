import { defaultSpaceTheme, themePresets } from "@/features/appearance/presets";
import type { SpaceTheme, ThemeMode } from "@/features/appearance/model";
import { connectDb } from "@/server/lib/db";
import { badRequest, notFound } from "@/server/lib/errors";
import { optionalEnum, optionalObject, optionalText } from "@/server/lib/validate";
import { SpaceModel, type SpaceRecord } from "@/server/models/space.model";
import { cloneDefaults, toSpaceDTO } from "./mappers";

async function ensureSpace(userId: string): Promise<SpaceRecord> {
  const existing = await SpaceModel.findOne({ userId }).lean<SpaceRecord>();
  if (existing) return existing;
  const now = new Date().toISOString();
  const created = await SpaceModel.create({
    userId,
    ...cloneDefaults(defaultSpaceTheme),
    createdAt: now,
    updatedAt: now,
  });
  return created.toObject() as SpaceRecord;
}

export async function getSpace(userId: string): Promise<SpaceTheme> {
  await connectDb();
  return toSpaceDTO(await ensureSpace(userId));
}

/** Update the app theme. A preset id loads that preset's palettes. */
export async function updateSpace(userId: string, body: Record<string, unknown>): Promise<SpaceTheme> {
  await connectDb();
  const space = await ensureSpace(userId);

  const mode = optionalEnum<ThemeMode>(body.mode, "Theme mode", ["light", "dark", "system"]);
  const presetId = optionalText(body.preset, "Theme preset", { max: 60 });
  const lightPatch = optionalObject(body.light, "Light palette");
  const darkPatch = optionalObject(body.dark, "Dark palette");

  let light = { ...space.light };
  let dark = { ...space.dark };
  let preset = space.preset;

  if (presetId) {
    const match = themePresets.find((p) => p.id === presetId);
    if (!match) throw badRequest("That theme preset does not exist.");
    light = cloneDefaults(match.light);
    dark = cloneDefaults(match.dark);
    preset = match.id;
  }

  if (lightPatch) light = { ...light, ...lightPatch };
  if (darkPatch) dark = { ...dark, ...darkPatch };

  const updated = await SpaceModel.findOneAndUpdate(
    { userId },
    {
      $set: {
        mode: mode ?? space.mode,
        preset,
        light,
        dark,
        updatedAt: new Date().toISOString(),
      },
    },
    { returnDocument: "after" }
  ).lean<SpaceRecord>();
  if (!updated) throw notFound("Space not found.");
  return toSpaceDTO(updated);
}

export async function resetSpace(userId: string): Promise<SpaceTheme> {
  await connectDb();
  await ensureSpace(userId);
  const updated = await SpaceModel.findOneAndUpdate(
    { userId },
    { $set: { ...cloneDefaults(defaultSpaceTheme), updatedAt: new Date().toISOString() } },
    { returnDocument: "after" }
  ).lean<SpaceRecord>();
  if (!updated) throw notFound("Space not found.");
  return toSpaceDTO(updated);
}
