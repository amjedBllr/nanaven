/**
 * Server environment access. Values are read lazily so a missing variable
 * fails a request with a clear message instead of breaking the build.
 */
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export const serverEnv = {
  get mongoUri(): string {
    return requireEnv("MONGODB_URI");
  },
  get mongoDb(): string {
    return process.env.MONGODB_DB || "nanaven";
  },
  get authSecret(): string {
    return requireEnv("AUTH_SECRET");
  },
  get cloudinaryUrl(): string {
    return requireEnv("CLOUDINARY_URL");
  },
};
