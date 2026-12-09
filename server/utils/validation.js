import mongoose from "mongoose";

export const VALID_RECURRENCES = new Set(["none", "daily", "weekly", "monthly"]);
export const VALID_PROJECT_VIEWS = new Set(["list", "board", "calendar"]);
export const VALID_TYPES = new Set(["personal", "team"]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d(\s*-\s*([01]\d|2[0-3]):[0-5]\d)?$/;

export function isValidObjectId(id) {
  return typeof id === "string"
    ? mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id
    : mongoose.Types.ObjectId.isValid(id);
}

export function isValidEmail(email) {
  return typeof email === "string" && EMAIL_RE.test(email.trim().toLowerCase());
}

export function isValidDueTime(value) {
  if (value === "" || value === null || value === undefined) return true;
  return typeof value === "string" && TIME_RE.test(value.trim());
}

export function parseDueDate(value) {
  if (value === null || value === "" || value === undefined) return { valid: true, value: null };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { valid: false, value: null };
  return { valid: true, value: date };
}

export function normalizeLabels(labels) {
  const raw = Array.isArray(labels)
    ? labels
    : typeof labels === "string"
      ? labels.split(",")
      : [];

  const seen = new Set();
  const result = [];
  for (const item of raw) {
    const clean = String(item || "").trim().slice(0, 40);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= 20) break;
  }
  return result;
}

export function normalizeSubtasks(subtasks) {
  if (!Array.isArray(subtasks)) return [];
  return subtasks
    .map((item) => {
      const title = String(item?.title || "").trim().slice(0, 200);
      if (!title) return null;
      const entry = { title, done: Boolean(item?.done) };
      if (item?._id && isValidObjectId(String(item._id))) {
        entry._id = item._id;
      }
      return entry;
    })
    .filter(Boolean)
    .slice(0, 50);
}

export function normalizeRecurrence(value) {
  const clean = String(value || "none").trim().toLowerCase();
  return VALID_RECURRENCES.has(clean) ? clean : "none";
}

export function computeNextDueDate(currentDueDate, recurrence) {
  if (!recurrence || recurrence === "none") return null;
  const base = currentDueDate ? new Date(currentDueDate) : new Date();
  if (Number.isNaN(base.getTime())) return null;

  const next = new Date(base.getTime());
  if (recurrence === "daily") {
    next.setDate(next.getDate() + 1);
  } else if (recurrence === "weekly") {
    next.setDate(next.getDate() + 7);
  } else if (recurrence === "monthly") {
    const day = next.getDate();
    next.setMonth(next.getMonth() + 1);
    if (next.getDate() < day) {
      next.setDate(0);
    }
  } else {
    return null;
  }
  return next;
}

export function getProjectAccess(project, userId, userEmail) {
  if (!project) return null;
  if (String(project.userId) === String(userId)) return "owner";
  const normalizedEmail = String(userEmail || "").trim().toLowerCase();
  if (!normalizedEmail || !Array.isArray(project.sharedWith)) return null;
  const entry = project.sharedWith.find(
    (member) => String(member?.email || "").trim().toLowerCase() === normalizedEmail
  );
  if (!entry) return null;
  return entry.role === "editor" ? "editor" : "viewer";
}

export function buildAccessibleProjectsQuery(userId, userEmail) {
  const normalizedEmail = String(userEmail || "").trim().toLowerCase();
  if (!normalizedEmail) return { userId };
  return {
    $or: [{ userId }, { "sharedWith.email": normalizedEmail }],
  };
}
