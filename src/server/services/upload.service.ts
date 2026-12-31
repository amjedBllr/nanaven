import { cloudFolders, destroyImage, uploadImageBuffer } from "@/server/lib/cloudinary";
import { connectDb } from "@/server/lib/db";
import { badRequest } from "@/server/lib/errors";

/**
 * Upload a cover or background image for the signed-in user.
 * A compressed copy goes to the user's uploads folder, and an untouched copy
 * goes to the backup folder, which is never changed or deleted later.
 */
export async function uploadUserImage(userId: string, buffer: Buffer): Promise<{ url: string }> {
  await connectDb();
  if (!buffer.length) throw badRequest("The image file is empty.");
  const primary = await uploadImageBuffer(buffer, { folder: cloudFolders.userUploads(userId), compress: true });
  try {
    await uploadImageBuffer(buffer, { folder: cloudFolders.backupImages, compress: false });
  } catch (error) {
    await destroyImage(primary.publicId);
    throw error;
  }
  return { url: primary.url };
}
