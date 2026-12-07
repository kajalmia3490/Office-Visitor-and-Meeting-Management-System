import mongoose from "mongoose";
import { env } from "./env.js";
import { logger } from "../utils/logger.js";

mongoose.set("strictQuery", true);

/** Reuse one connection across Vercel serverless invocations. */
const globalCache = globalThis;

if (!globalCache.__mongooseCache) {
  globalCache.__mongooseCache = { conn: null, promise: null };
}

const cache = globalCache.__mongooseCache;

export async function connectDB(uri = env.MONGODB_URI) {
  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  if (mongoose.connection.readyState === 2) {
    cache.conn = await mongoose.connection.asPromise();
    return cache.conn;
  }

  if (!cache.promise) {
    const options = { bufferCommands: false };
    if (env.MONGODB_DB_NAME) options.dbName = env.MONGODB_DB_NAME;

    cache.promise = mongoose.connect(uri, options).then((instance) => {
      logger.info(`MongoDB connected (${instance.connection.name})`);
      return instance.connection;
    });
  }

  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null;
    cache.conn = null;
    throw err;
  }

  return cache.conn;
}

export async function disconnectDB() {
  cache.promise = null;
  cache.conn = null;
  await mongoose.disconnect();
}

export function dbReadyState() {
  return mongoose.connection.readyState;
}