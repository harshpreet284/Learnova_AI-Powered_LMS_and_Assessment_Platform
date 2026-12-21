import mongoose from "mongoose";
import { env } from "./env.js";

const CONNECTION_STATES = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

export function getDatabaseStatus() {
  if (!env.mongodbUri) {
    return "unconfigured";
  }
  return CONNECTION_STATES[mongoose.connection.readyState] || "unknown";
}

export async function connectDB() {
  if (!env.mongodbUri) {
    console.warn(
      "[db] MONGODB_URI is not configured. Skipping live MongoDB connection."
    );
    return false;
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[db] Connected to MongoDB (${mongoose.connection.name})`);
    return true;
  } catch (error) {
    console.error(`[db] MongoDB connection failed: ${error.message}`);
    return false;
  }
}
