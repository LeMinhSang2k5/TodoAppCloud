import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { DEFAULT_SETTINGS, mergeSettings } from "../constants/defaultSettings.js";
import Folder from "../models/Folder.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import User from "../models/User.js";
import { isValidEmail } from "../utils/validation.js";

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json({
      settings: mergeSettings(user.settings),
      user: { _id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    return next(err);
  }
});

router.patch("/", async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const current = mergeSettings(user.settings);
    const incoming = req.body?.settings;

    if (incoming && typeof incoming === "object" && !Array.isArray(incoming)) {
      for (const section of Object.keys(DEFAULT_SETTINGS)) {
        const sectionPatch = incoming[section];
        if (!sectionPatch || typeof sectionPatch !== "object" || Array.isArray(sectionPatch)) {
          continue;
        }
        const allowedKeys = Object.keys(DEFAULT_SETTINGS[section]);
        for (const key of allowedKeys) {
          if (Object.prototype.hasOwnProperty.call(sectionPatch, key) && sectionPatch[key] !== undefined) {
            current[section][key] = sectionPatch[key];
          }
        }
      }
    }

    user.settings = current;
    user.markModified("settings");
    await user.save();

    return res.json({
      settings: mergeSettings(user.settings),
      user: { _id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    return next(err);
  }
});

router.patch("/account", async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const name = req.body?.name ?? req.body?.fullName;
    const email = req.body?.email ?? req.body?.gmail;
    const { currentPassword, newPassword } = req.body || {};

    if (name !== undefined && String(name).trim()) {
      user.name = String(name).trim().slice(0, 120);
    }

    if (email !== undefined && String(email).trim()) {
      const normalized = String(email).toLowerCase().trim();
      if (!isValidEmail(normalized)) {
        return res.status(400).json({ message: "Please provide a valid email address" });
      }
      const taken = await User.findOne({ email: normalized, _id: { $ne: user._id } });
      if (taken) return res.status(409).json({ message: "Email already in use" });
      user.email = normalized;
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: "Current password is required" });
      }
      const valid = await user.comparePassword(currentPassword);
      if (!valid) return res.status(401).json({ message: "Current password is incorrect" });
      if (typeof newPassword !== "string" || newPassword.length < 6) {
        return res.status(400).json({ message: "New password must be at least 6 characters" });
      }
      user.password = newPassword;
    }

    await user.save();
    return res.json({ user: { _id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    return next(err);
  }
});

router.get("/export", async (req, res, next) => {
  try {
    const userId = req.user.id;
    const [tasks, projects, folders] = await Promise.all([
      Task.find({ userId }).sort({ createdAt: -1 }),
      Project.find({ userId }).sort({ createdAt: -1 }),
      Folder.find({ userId }).sort({ createdAt: -1 }),
    ]);

    const payload = {
      exportedAt: new Date().toISOString(),
      tasks,
      projects,
      folders,
    };

    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", 'attachment; filename="taskflow-backup.json"');
    return res.send(JSON.stringify(payload, null, 2));
  } catch (err) {
    return next(err);
  }
});

export default router;
