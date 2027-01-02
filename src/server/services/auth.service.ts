import type { User as UserDTO } from "@/features/profile/model";
import { defaultProfileAppearance } from "@/features/profile/decorations";
import { defaultSpaceTheme } from "@/features/appearance/presets";
import { connectDb } from "@/server/lib/db";
import { conflict, notFound, unauthorized } from "@/server/lib/errors";
import { hashPassword, verifyPassword } from "@/server/lib/password";
import type { Doc } from "@/server/lib/serialize";
import { readPassword, readUsername, requireText } from "@/server/lib/validate";
import { ProfileModel, type ProfileRecord } from "@/server/models/profile.model";
import { SpaceModel } from "@/server/models/space.model";
import { UserModel, type UserRecord } from "@/server/models/user.model";
import { cloneDefaults, toUserDTO } from "./mappers";
import { createNotification } from "./notification.service";

/** Create credentials, a profile, and a space for a new user. */
export async function registerUser(input: {
  username?: unknown;
  password?: unknown;
  displayName?: unknown;
}): Promise<UserDTO> {
  await connectDb();
  const username = readUsername(input.username);
  const password = readPassword(input.password);
  const displayName = requireText(input.displayName, "Display name", { min: 1, max: 60 });

  const existing = await UserModel.exists({ username });
  if (existing) throw conflict("That username is already taken.");

  const now = new Date().toISOString();
  const passwordHash = await hashPassword(password);

  let userDoc;
  try {
    userDoc = await UserModel.create({ username, passwordHash, createdAt: now, updatedAt: now });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) throw conflict("That username is already taken.");
    throw error;
  }

  const userId = String(userDoc._id);
  const profileDoc = await ProfileModel.create({
    userId,
    name: displayName,
    bio: "",
    avatar: null,
    avatarPublicId: null,
    avatarColor: "#d9b18f",
    cover: null,
    coverPublicId: null,
    pronouns: "",
    location: "",
    joinedAt: now,
    appearance: cloneDefaults(defaultProfileAppearance),
    createdAt: now,
    updatedAt: now,
  });

  await SpaceModel.create({
    userId,
    ...cloneDefaults(defaultSpaceTheme),
    createdAt: now,
    updatedAt: now,
  });

  await createNotification({
    recipientId: userId,
    type: "welcome",
    title: `Welcome to Nanaven, ${displayName}`,
    body: "Your little place is ready. Start a collection or a canvas whenever you like.",
    link: "/home",
  });

  return toUserDTO(userDoc.toObject() as Doc<UserRecord>, profileDoc.toObject() as ProfileRecord);
}

/** Check username and password. Returns the user on success. */
export async function loginUser(input: { username?: unknown; password?: unknown }): Promise<UserDTO> {
  await connectDb();
  const username = readUsername(input.username);
  if (typeof input.password !== "string" || input.password.length === 0) {
    throw unauthorized("Enter your password.");
  }

  const user = await UserModel.findOne({ username }).lean<Doc<UserRecord>>();
  if (!user) throw unauthorized("That username or password is not correct.");
  const matches = await verifyPassword(input.password, user.passwordHash);
  if (!matches) throw unauthorized("That username or password is not correct.");

  const profile = await ProfileModel.findOne({ userId: String(user._id) }).lean<ProfileRecord>();
  return toUserDTO(user, profile);
}

/** Return the public user shape for one id. */
export async function getUserDTO(userId: string): Promise<UserDTO> {
  await connectDb();
  const user = await UserModel.findById(userId).lean<Doc<UserRecord>>();
  if (!user) throw notFound("User not found.");
  const profile = await ProfileModel.findOne({ userId }).lean<ProfileRecord>();
  return toUserDTO(user, profile);
}
