import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import fs from "fs";
import helmet from "helmet";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import authRouter from "./routes/auth.js";
import foldersRouter from "./routes/folders.js";
import projectsRouter from "./routes/projects.js";
import settingsRouter from "./routes/settings.js";
import tasksRouter from "./routes/tasks.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.join(__dirname, "..", "dist");

function buildCorsOptions() {
  const raw = process.env.CORS_ORIGIN?.trim();
  if (!raw || raw === "*") return {};
  const allowedOrigins = raw
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  };
}

export function createApp({ enableRateLimit = true } = {}) {
  const app = express();
  const serveFrontend = process.env.NODE_ENV === "production" && fs.existsSync(distPath);

  app.set("trust proxy", 1);
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors(buildCorsOptions()));
  app.use(express.json({ limit: "1mb" }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many authentication attempts. Please try again later." },
  });

  app.get("/api/health", (_req, res) => {
    const mongoState = mongoose.connection.readyState;
    const requiresDb = Boolean(process.env.MONGODB_URI);
    const healthy = !requiresDb || mongoState === 1;
    res.status(healthy ? 200 : 503).json({
      ok: healthy,
      mongoState,
      uptime: Math.round(process.uptime()),
    });
  });

  if (enableRateLimit) {
    app.use("/api/auth", authLimiter, authRouter);
  } else {
    app.use("/api/auth", authRouter);
  }

  app.use("/api/tasks", tasksRouter);
  app.use("/api/projects", projectsRouter);
  app.use("/api/folders", foldersRouter);
  app.use("/api/settings", settingsRouter);

  if (serveFrontend) {
    app.use(express.static(distPath));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.use((err, _req, res, _next) => {
    if (err?.message === "Not allowed by CORS") {
      return res.status(403).json({ message: "Origin not allowed" });
    }
    if (err?.name === "CastError") {
      return res.status(400).json({ message: "Invalid identifier format" });
    }
    if (err?.name === "ValidationError") {
      return res.status(400).json({ message: "Validation failed" });
    }
    if (err?.type === "entity.parse.failed") {
      return res.status(400).json({ message: "Malformed JSON body" });
    }
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  });

  return { app, serveFrontend };
}
