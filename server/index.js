import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import fs from "fs";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import authRouter from "./routes/auth.js";
import foldersRouter from "./routes/folders.js";
import projectsRouter from "./routes/projects.js";
import settingsRouter from "./routes/settings.js";
import tasksRouter from "./routes/tasks.js";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.join(__dirname, "..", "dist");
const serveFrontend = process.env.NODE_ENV === "production" && fs.existsSync(distPath);

const app = express();
const PORT = Number(process.env.PORT || 5050);

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, mongoState: mongoose.connection.readyState });
});

app.use("/api/auth", authRouter);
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
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
});

async function startServer() {
  app.listen(PORT, "0.0.0.0", () => {
    const mode = serveFrontend ? "API + frontend" : "API only";
    console.log(`${mode} running on port ${PORT}`);
  });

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
