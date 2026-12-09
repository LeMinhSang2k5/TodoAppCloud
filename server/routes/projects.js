import express from "express";
import { requireAuth, resolveUserEmail } from "../middleware/auth.js";
import Folder from "../models/Folder.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import {
  VALID_PROJECT_VIEWS,
  VALID_TYPES,
  buildAccessibleProjectsQuery,
  getProjectAccess,
  isValidEmail,
  isValidObjectId,
} from "../utils/validation.js";

const router = express.Router();
router.use(requireAuth);

function normalizeSharedWith(value, ownerEmail = "") {
  if (!Array.isArray(value)) return [];

  const normalizedOwner = String(ownerEmail || "").trim().toLowerCase();
  const seen = new Set();
  return value.reduce((members, item) => {
    const email = String(item?.email || "").trim().toLowerCase();
    if (!email || !isValidEmail(email) || email === normalizedOwner || seen.has(email)) {
      return members;
    }
    seen.add(email);
    const invitedAt = item?.invitedAt ? new Date(item.invitedAt) : new Date();
    members.push({
      email,
      role: item?.role === "editor" ? "editor" : "viewer",
      status: item?.status === "accepted" ? "accepted" : "pending",
      invitedAt: Number.isNaN(invitedAt.getTime()) ? new Date() : invitedAt,
    });
    return members;
  }, []);
}

function serializeProject(projectDoc, userId, userEmail) {
  const obj = typeof projectDoc.toObject === "function" ? projectDoc.toObject() : { ...projectDoc };
  const accessRole = getProjectAccess(obj, userId, userEmail) || "viewer";
  return {
    ...obj,
    accessRole,
    isSharedWithMe: accessRole !== "owner",
  };
}

// GET /api/projects
router.get("/", async (req, res, next) => {
  try {
    const userEmail = await resolveUserEmail(req);
    const query = buildAccessibleProjectsQuery(req.user.id, userEmail);
    const projects = await Project.find(query).sort({ createdAt: 1 });

    // Mark pending invitations as accepted when the invited user accesses their projects
    if (userEmail) {
      const pendingSharedIds = projects
        .filter(
          (p) =>
            String(p.userId) !== String(req.user.id) &&
            p.sharedWith?.some((m) => m.email === userEmail && m.status === "pending")
        )
        .map((p) => p._id);

      if (pendingSharedIds.length > 0) {
        await Project.updateMany(
          { _id: { $in: pendingSharedIds }, "sharedWith.email": userEmail },
          { $set: { "sharedWith.$.status": "accepted" } }
        );
        projects.forEach((p) => {
          if (pendingSharedIds.some((id) => String(id) === String(p._id))) {
            p.sharedWith?.forEach((m) => {
              if (m.email === userEmail) m.status = "accepted";
            });
          }
        });
      }
    }

    return res.json(projects.map((p) => serializeProject(p, req.user.id, userEmail)));
  } catch (err) {
    return next(err);
  }
});

// GET /api/projects/:id
router.get("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    const userEmail = await resolveUserEmail(req);
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    const access = getProjectAccess(project, req.user.id, userEmail);
    if (!access) {
      return res.status(403).json({ message: "You do not have access to this project" });
    }

    return res.json(serializeProject(project, req.user.id, userEmail));
  } catch (err) {
    return next(err);
  }
});

// POST /api/projects
router.post("/", async (req, res, next) => {
  try {
    const { name, color, view, type, folderId, sharedWith } = req.body || {};

    if (!name?.trim()) {
      return res.status(400).json({ message: "Project name is required" });
    }

    const safeView = VALID_PROJECT_VIEWS.has(view) ? view : "list";
    const safeType = VALID_TYPES.has(type) ? type : "personal";

    let resolvedFolderId = null;
    if (folderId) {
      if (!isValidObjectId(String(folderId))) {
        return res.status(400).json({ message: "Invalid folder ID" });
      }
      const folder = await Folder.findOne({ _id: folderId, userId: req.user.id });
      if (!folder) {
        return res.status(400).json({ message: "Folder not found" });
      }
      resolvedFolderId = folder._id;
    }

    const userEmail = await resolveUserEmail(req);
    const colorName = Project.COLOR_MAP[color] ? color : "Violet";
    const colorHex = Project.COLOR_MAP[colorName];

    const project = await Project.create({
      userId: req.user.id,
      name: name.trim().slice(0, 120),
      color: colorName,
      colorHex,
      view: safeView,
      type: safeType,
      folderId: resolvedFolderId,
      sharedWith: normalizeSharedWith(sharedWith, userEmail),
    });

    return res.status(201).json(serializeProject(project, req.user.id, userEmail));
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/projects/:id
router.patch("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findOne({ _id: req.params.id, userId: req.user.id });
    if (!project) return res.status(404).json({ message: "Project not found" });

    const prevName = project.name;
    const { name, color, view, isFavorite, type, folderId, sharedWith } = req.body || {};

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ message: "Project name cannot be empty" });
      }
      project.name = String(name).trim().slice(0, 120);
    }

    if (color !== undefined) {
      if (Project.COLOR_MAP[color]) {
        project.color = color;
        project.colorHex = Project.COLOR_MAP[color];
      }
    }

    if (view !== undefined && VALID_PROJECT_VIEWS.has(view)) {
      project.view = view;
    }

    if (type !== undefined && VALID_TYPES.has(type)) {
      project.type = type;
    }

    if (isFavorite !== undefined) {
      project.isFavorite = Boolean(isFavorite);
    }

    if (folderId !== undefined) {
      if (!folderId) {
        project.folderId = null;
      } else {
        if (!isValidObjectId(String(folderId))) {
          return res.status(400).json({ message: "Invalid folder ID" });
        }
        const folder = await Folder.findOne({ _id: folderId, userId: req.user.id });
        if (!folder) {
          return res.status(400).json({ message: "Folder not found" });
        }
        project.folderId = folder._id;
      }
    }

    const userEmail = await resolveUserEmail(req);
    if (sharedWith !== undefined) {
      project.sharedWith = normalizeSharedWith(sharedWith, userEmail);
    }

    await project.save();

    // Sync denormalized project name onto tasks when renamed
    if (project.name !== prevName) {
      await Task.updateMany(
        { projectId: project._id },
        { $set: { project: project.name } }
      );
    }

    return res.json(serializeProject(project, req.user.id, userEmail));
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/projects/:id
router.delete("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    const deleted = await Project.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!deleted) return res.status(404).json({ message: "Project not found" });
    await Task.deleteMany({ projectId: deleted._id });
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

export default router;
