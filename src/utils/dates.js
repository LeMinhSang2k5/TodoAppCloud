function pad2(n) {
  return String(n).padStart(2, "0");
}

export function toLocalDateString(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function getTodayDateString() {
  return toLocalDateString(new Date());
}

export function getTomorrowDateString() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toLocalDateString(d);
}

export function toDateKey(dateInput) {
  if (!dateInput) return "";

  if (typeof dateInput === "string") {
    const trimmed = dateInput.trim();
    // Match date-only strings or UTC midnight timestamps stored from date-only inputs
    const isoDateOnly = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T00:00:00(?:\.000)?Z$)/);
    if (isoDateOnly) return `${isoDateOnly[1]}-${isoDateOnly[2]}-${isoDateOnly[3]}`;
  }

  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function dateFromKey(dateKey) {
  if (!dateKey) return null;
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function parseLocalDate(dateInput) {
  const key = toDateKey(dateInput);
  return dateFromKey(key);
}

export function isToday(dateInput) {
  const key = toDateKey(dateInput);
  if (!key) return false;
  return key === getTodayDateString();
}

export function isFutureDate(dateInput) {
  const key = toDateKey(dateInput);
  if (!key) return false;
  return key > getTodayDateString();
}

export function isPastDate(dateInput) {
  const key = toDateKey(dateInput);
  if (!key) return false;
  return key < getTodayDateString();
}

export function formatDate(dateInput) {
  if (!dateInput) return "";
  const key = toDateKey(dateInput);
  const d = dateFromKey(key);
  if (!d) return "";
  if (isToday(dateInput)) return "Hôm nay";

  if (key === getTomorrowDateString()) {
    return "Ngày mai";
  }

  return d.toLocaleDateString("vi-VN", { weekday: "short", day: "numeric", month: "short" });
}

export function groupTasksByDate(tasks) {
  const groups = new Map();
  const sorted = [...tasks].sort((a, b) => {
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return toDateKey(a.dueDate).localeCompare(toDateKey(b.dueDate));
  });

  sorted.forEach((task) => {
    const key = task.dueDate ? toDateKey(task.dueDate) : "no-date";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(task);
  });

  return groups;
}
