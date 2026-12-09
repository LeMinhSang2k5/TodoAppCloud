import express from "express";
import { requireAuth } from "../middleware/auth.js";
import Folder from "../models/Folder.js";
import Project from "../models/Project.js";
import { VALID_TYPES, isValidObjectId } from "../utils/validation.js";

const router = express.Router();
router.use(requireAuth);

// GET /api/folders
router.get("/", async (req, res, next) => {
  try {
    const folders = await Folder.find({ userId: req.user.id }).sort({ createdAt: 1 });
    return res.json(folders);
  } catch (err) {
    return next(err);
  }
});

// POST /api/folders
router.post("/", async (req, res, next) => {
  try {
    const { name, type } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ message: "Folder name is required" });
    const safeType = VALID_TYPES.has(type) ? type : "personal";
    const folder = await Folder.create({
      userId: req.user.id,
      name: name.trim().slice(0, 100),
      type: safeType,
    });
    return res.status(201).json(folder);
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/folders/:id
router.patch("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid folder ID" });
    }
    const folder = await Folder.findOne({ _id: req.params.id, userId: req.user.id });
    if (!folder) return res.status(404).json({ message: "Folder not found" });

    const { name, type, isCollapsed } = req.body || {};
    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ message: "Folder name cannot be empty" });
      }
      folder.name = String(name).trim().slice(0, 100);
    }
    if (type !== undefined && VALID_TYPES.has(type)) {
      folder.type = type;
    }
    if (isCollapsed !== undefined) {
      folder.isCollapsed = Boolean(isCollapsed);
    }

    await folder.save();
    return res.json(folder);
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/folders/:id – also unlinks projects inside
router.delete("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid folder ID" });
    }
    const deleted = await Folder.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!deleted) return res.status(404).json({ message: "Folder not found" });
    await Project.updateMany(
      { userId: req.user.id, folderId: deleted._id },
      { $set: { folderId: null } }
    );
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

export default router;
