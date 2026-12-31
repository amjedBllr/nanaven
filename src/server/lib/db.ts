import mongoose from "mongoose";
import { serverEnv } from "./env";

interface MongooseCache {
  connection: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

/**
 * Next.js reloads modules in development. Keep one connection on globalThis so
 * every hot reload reuses the same MongoDB connection instead of opening new ones.
 */
const globalForMongoose = globalThis as unknown as { __nanavenMongoose?: MongooseCache };
const cache: MongooseCache = (globalForMongoose.__nanavenMongoose ??= { connection: null, promise: null });

export async function connectDb(): Promise<typeof mongoose> {
  if (cache.connection) return cache.connection;
  if (!cache.promise) {
    cache.promise = mongoose.connect(serverEnv.mongoUri, {
      dbName: serverEnv.mongoDb,
      serverSelectionTimeoutMS: 15000,
    });
  }
  try {
    cache.connection = await cache.promise;
    return cache.connection;
  } catch (error) {
    // Clear the failed promise so the next request can try again.
    cache.promise = null;
    throw error;
  }
}
