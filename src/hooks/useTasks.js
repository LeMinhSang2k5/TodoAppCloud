import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";

export function useTasks(isAuthenticated, options = {}) {
  const { addToBottom = false } = options;
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!isAuthenticated) {
      setTasks([]);
      setError("");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await api.get("/tasks");
      setTasks(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    reload();
  }, [reload]);

  const addTask = useCallback(async (taskData) => {
    const created = await api.post("/tasks", taskData);
    setTasks((prev) => (addToBottom ? [...prev, created] : [created, ...prev]));
    return created;
  }, [addToBottom]);

  const toggleTask = useCallback(async (id) => {
    // Optimistic update
    setTasks((prev) =>
      prev.map((t) =>
        t._id === id
          ? { ...t, done: !t.done, completedAt: !t.done ? new Date().toISOString() : null }
          : t
      )
    );
    try {
      const response = await api.patch(`/tasks/${id}/toggle`, {});
      const { nextTask, ...updated } = response || {};
      setTasks((prev) => {
        const mapped = prev.map((t) => (t._id === id ? updated : t));
        if (nextTask && !mapped.some((t) => t._id === nextTask._id)) {
          return addToBottom ? [...mapped, nextTask] : [nextTask, ...mapped];
        }
        return mapped;
      });
      return response;
    } catch (err) {
      // Revert on failure
      await reload();
      throw err;
    }
  }, [addToBottom, reload]);

  const updateTask = useCallback(async (id, data) => {
    const response = await api.patch(`/tasks/${id}`, data);
    const { nextTask, ...updated } = response || {};
    setTasks((prev) => {
      const mapped = prev.map((t) => (t._id === id ? updated : t));
      if (nextTask && !mapped.some((t) => t._id === nextTask._id)) {
        return addToBottom ? [...mapped, nextTask] : [nextTask, ...mapped];
      }
      return mapped;
    });
    return response;
  }, [addToBottom]);

  const deleteTask = useCallback(async (id) => {
    const removed = tasks.find((t) => t._id === id) || null;
    setTasks((prev) => prev.filter((t) => t._id !== id));
    try {
      await api.delete(`/tasks/${id}`);
      return removed;
    } catch (err) {
      await reload();
      throw err;
    }
  }, [tasks, reload]);

  return { tasks, loading, error, addTask, toggleTask, updateTask, deleteTask, reload };
}
