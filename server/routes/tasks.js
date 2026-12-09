import express from "express";
import { requireAuth, resolveUserEmail } from "../middleware/auth.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import {
  buildAccessibleProjectsQuery,
  computeNextDueDate,
  getProjectAccess,
  isValidDueTime,
  isValidObjectId,
  normalizeLabels,
  normalizeRecurrence,
  normalizeSubtasks,
  parseDueDate,
} from "../utils/validation.js";

const router = express.Router();
router.use(requireAuth);

async function canWriteTask(task, userId, userEmail) {
  if (task.projectId) {
    const project = await Project.findById(task.projectId);
    if (project) {
      const access = getProjectAccess(project, userId, userEmail);
      return access === "owner" || access === "editor";
    }
  }
  return String(task.userId) === String(userId);
}

async function spawnRecurringTask(completedTask) {
  if (!completedTask.recurrence || completedTask.recurrence === "none") return null;
  const nextDueDate = computeNextDueDate(completedTask.dueDate, completedTask.recurrence);
  if (!nextDueDate) return null;

  return Task.create({
    userId: completedTask.userId,
    projectId: completedTask.projectId,
    title: completedTask.title,
    note: completedTask.note,
    project: completedTask.project,
    labels: completedTask.labels || [],
    subtasks: (completedTask.subtasks || []).map((st) => ({ title: st.title, done: false })),
    recurrence: completedTask.recurrence,
    priority: completedTask.priority,
    dueDate: nextDueDate,
    dueTime: completedTask.dueTime || "",
    done: false,
    completedAt: null,
  });
}

// GET /api/tasks
router.get("/", async (req, res, next) => {
  try {
    const userEmail = await resolveUserEmail(req);
    const accessibleProjects = await Project.find(
      buildAccessibleProjectsQuery(req.user.id, userEmail)
    )
      .select("_id")
      .lean();
    const accessibleProjectIds = accessibleProjects.map((p) => p._id);

    const query = accessibleProjectIds.length
      ? { $or: [{ userId: req.user.id }, { projectId: { $in: accessibleProjectIds } }] }
      : { userId: req.user.id };

    const tasks = await Task.find(query).sort({ createdAt: -1 });
    return res.json(tasks);
  } catch (err) {
    return next(err);
  }
});

// POST /api/tasks
router.post("/", async (req, res, next) => {
  try {
    const {
      title,
      note,
      project,
      projectId,
      labels,
      subtasks,
      recurrence,
      priority,
      dueDate,
      dueTime,
    } = req.body || {};

    if (!title?.trim()) {
      return res.status(400).json({ message: "title is required" });
    }

    const parsedDate = parseDueDate(dueDate);
    if (!parsedDate.valid) {
      return res.status(400).json({ message: "Invalid dueDate" });
    }
    if (!isValidDueTime(dueTime)) {
      return res.status(400).json({ message: "Invalid dueTime format (expected HH:MM)" });
    }

    const numericPriority = priority === undefined ? 4 : Number(priority);
    if (!Number.isInteger(numericPriority) || numericPriority < 1 || numericPriority > 4) {
      return res.status(400).json({ message: "priority must be an integer between 1 and 4" });
    }

    let resolvedProjectId = null;
    let resolvedProjectName = String(project || "Inbox").trim() || "Inbox";
    if (projectId) {
      if (!isValidObjectId(String(projectId))) {
        return res.status(400).json({ message: "Invalid project ID" });
      }
      const foundProject = await Project.findById(projectId);
      if (!foundProject) {
        return res.status(400).json({ message: "Invalid project" });
      }
      const userEmail = await resolveUserEmail(req);
      const access = getProjectAccess(foundProject, req.user.id, userEmail);
      if (access !== "owner" && access !== "editor") {
        return res.status(403).json({ message: "You do not have permission to add tasks to this project" });
      }
      resolvedProjectId = foundProject._id;
      resolvedProjectName = foundProject.name;
    }

    const task = await Task.create({
      userId: req.user.id,
      projectId: resolvedProjectId,
      title: title.trim().slice(0, 300),
      note: typeof note === "string" ? note.trim().slice(0, 4000) : "",
      project: resolvedProjectName,
      labels: normalizeLabels(labels),
      subtasks: normalizeSubtasks(subtasks),
      recurrence: normalizeRecurrence(recurrence),
      priority: numericPriority,
      dueDate: parsedDate.value,
      dueTime: typeof dueTime === "string" ? dueTime.trim() : "",
    });

    return res.status(201).json(task);
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/tasks/:id
router.patch("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    const userEmail = await resolveUserEmail(req);
    const writable = await canWriteTask(task, req.user.id, userEmail);
    if (!writable) {
      return res.status(403).json({ message: "You do not have permission to edit this task" });
    }

    const wasDone = Boolean(task.done);
    const body = req.body || {};

    if (body.title !== undefined) {
      if (!String(body.title).trim()) {
        return res.status(400).json({ message: "title cannot be empty" });
      }
      task.title = String(body.title).trim().slice(0, 300);
    }

    if (body.note !== undefined) {
      task.note = typeof body.note === "string" ? body.note.trim().slice(0, 4000) : "";
    }

    if (body.labels !== undefined) {
      task.labels = normalizeLabels(body.labels);
    }

    if (body.subtasks !== undefined) {
      task.subtasks = normalizeSubtasks(body.subtasks);
    }

    if (body.recurrence !== undefined) {
      task.recurrence = normalizeRecurrence(body.recurrence);
    }

    if (body.priority !== undefined) {
      const numericPriority = Number(body.priority);
      if (!Number.isInteger(numericPriority) || numericPriority < 1 || numericPriority > 4) {
        return res.status(400).json({ message: "priority must be an integer between 1 and 4" });
      }
      task.priority = numericPriority;
    }

    if (body.dueDate !== undefined) {
      const parsedDate = parseDueDate(body.dueDate);
      if (!parsedDate.valid) {
        return res.status(400).json({ message: "Invalid dueDate" });
      }
      task.dueDate = parsedDate.value;
    }

    if (body.dueTime !== undefined) {
      if (!isValidDueTime(body.dueTime)) {
        return res.status(400).json({ message: "Invalid dueTime format (expected HH:MM)" });
      }
      task.dueTime = typeof body.dueTime === "string" ? body.dueTime.trim() : "";
    }

    if (body.project !== undefined && body.projectId === undefined) {
      task.project = String(body.project || "Inbox").trim() || "Inbox";
    }

    if (body.projectId !== undefined) {
      if (!body.projectId) {
        task.projectId = null;
        task.project = String(body.project || "Inbox").trim() || "Inbox";
      } else {
        if (!isValidObjectId(String(body.projectId))) {
          return res.status(400).json({ message: "Invalid project ID" });
        }
        const foundProject = await Project.findById(body.projectId);
        if (!foundProject) {
          return res.status(400).json({ message: "Invalid project" });
        }
        const access = getProjectAccess(foundProject, req.user.id, userEmail);
        if (access !== "owner" && access !== "editor") {
          return res.status(403).json({ message: "You do not have permission to move task to this project" });
        }
        task.projectId = foundProject._id;
        task.project = foundProject.name;
      }
    }

    if (body.done !== undefined) {
      task.done = Boolean(body.done);
      if (task.done && !task.completedAt) task.completedAt = new Date();
      if (!task.done) task.completedAt = null;
    }

    await task.save();

    let nextTask = null;
    if (!wasDone && task.done && task.recurrence && task.recurrence !== "none") {
      nextTask = await spawnRecurringTask(task);
    }

    const payload = task.toObject();
    if (nextTask) payload.nextTask = nextTask;
    return res.json(payload);
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/tasks/:id/toggle
router.patch("/:id/toggle", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    const userEmail = await resolveUserEmail(req);
    const writable = await canWriteTask(task, req.user.id, userEmail);
    if (!writable) {
      return res.status(403).json({ message: "You do not have permission to update this task" });
    }

    task.done = !task.done;
    task.completedAt = task.done ? new Date() : null;
    await task.save();

    let nextTask = null;
    if (task.done && task.recurrence && task.recurrence !== "none") {
      nextTask = await spawnRecurringTask(task);
    }

    const payload = task.toObject();
    if (nextTask) payload.nextTask = nextTask;
    return res.json(payload);
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/tasks/:id
router.delete("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    const userEmail = await resolveUserEmail(req);
    const writable = await canWriteTask(task, req.user.id, userEmail);
    if (!writable) {
      return res.status(403).json({ message: "You do not have permission to delete this task" });
    }

    await task.deleteOne();
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

export default router;
