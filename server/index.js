import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { validateJwtConfig } from "./config/jwt.js";

const PORT = Number(process.env.PORT || 5050);

async function startServer() {
  validateJwtConfig();

  const { app, serveFrontend } = createApp();

  const server = app.listen(PORT, "0.0.0.0", () => {
    const mode = serveFrontend ? "API + frontend" : "API only";
    console.log(`${mode} running on port ${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      try {
        if (mongoose.connection.readyState !== 0) {
          await mongoose.connection.close();
        }
      } finally {
        process.exit(0);
      }
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) {
    console.warn("MONGODB_URI not set – running without database");
    return;
  }

  try {
    await mongoose.connect(MONGODB_URI);
    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
  }
}

startServer();
