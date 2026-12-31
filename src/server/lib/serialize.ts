import type { Types } from "mongoose";

/** A lean document with its MongoDB id. */
export type Doc<T> = T & { _id: Types.ObjectId };

/** Turn a MongoDB document into a plain object with `id` instead of `_id`. */
export function toDTO<T extends object>(doc: T & { _id: Types.ObjectId }): Omit<T, "_id"> & { id: string } {
  const { _id, ...rest } = doc;
  return { ...rest, id: String(_id) } as Omit<T, "_id"> & { id: string };
}
