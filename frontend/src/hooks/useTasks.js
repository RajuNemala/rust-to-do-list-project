import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import * as api from "../services/api";

const CACHE_KEY = "todo_tasks_cache";

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) || [];
  } catch {
    return [];
  }
}

function writeCache(tasks) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(tasks));
  } catch {
    /* quota exceeded — ignore */
  }
}

export function useTasks(toast) {
  const [allTasks, setAllTasks] = useState(readCache);
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("position");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const prevRef = useRef([]);

  // Keep toast in a ref so it never triggers re-renders or effect re-runs
  const toastRef = useRef(toast);
  useEffect(() => { toastRef.current = toast; }, [toast]);

  /* ── Load all tasks from server ─────────────────────── */
  const loadTasks = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.fetchTasks({ limit: 200 });
      setAllTasks(data.tasks);
      writeCache(data.tasks);
    } catch (err) {
      toastRef.current?.error(err.message || "Failed to load tasks");
      // Fallback to localStorage cache
      setAllTasks(readCache());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  /* ── Client-side filter / search / sort ─────────────── */
  const filteredTasks = useMemo(() => {
    let result = [...allTasks];

    // Filter by status
    if (filter === "completed") result = result.filter((t) => t.completed);
    else if (filter === "pending") result = result.filter((t) => !t.completed);

    // Search
    if (search) {
      const s = search.toLowerCase();
      result = result.filter((t) => t.title.toLowerCase().includes(s));
    }

    // Sort
    switch (sort) {
      case "created_at":
        result.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        break;
      case "due_date":
        result.sort(
          (a, b) => (a.due_date || "z").localeCompare(b.due_date || "z")
        );
        break;
      case "priority": {
        const rank = { high: 0, medium: 1, low: 2 };
        result.sort((a, b) => rank[a.priority] - rank[b.priority]);
        break;
      }
      default:
        result.sort((a, b) => a.position - b.position);
    }

    return result;
  }, [allTasks, filter, search, sort]);

  /* ── Counts (always from full list) ─────────────────── */
  const counts = useMemo(
    () => ({
      all: allTasks.length,
      pending: allTasks.filter((t) => !t.completed).length,
      completed: allTasks.filter((t) => t.completed).length,
    }),
    [allTasks]
  );

  /* ── CRUD with optimistic updates ───────────────────── */

  const addTask = async (title, priority, dueDate) => {
    setActionLoading((p) => ({ ...p, add: true }));
    try {
      const task = await api.createTask(title, priority, dueDate);
      setAllTasks((prev) => {
        const next = [...prev, task];
        writeCache(next);
        return next;
      });
      toastRef.current?.success("Task added!");
    } catch (err) {
      toastRef.current?.error(err.message || "Failed to add task");
    } finally {
      setActionLoading((p) => ({ ...p, add: false }));
    }
  };

  const toggleTask = async (id) => {
    prevRef.current = allTasks;
    setActionLoading((p) => ({ ...p, [id]: true }));
    // Optimistic
    setAllTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
    try {
      await api.toggleTask(id);
      toastRef.current?.success("Task toggled!");
    } catch (err) {
      setAllTasks(prevRef.current);
      toastRef.current?.error(err.message || "Failed to toggle");
    } finally {
      setActionLoading((p) => ({ ...p, [id]: false }));
    }
  };

  const deleteTask = async (id) => {
    prevRef.current = allTasks;
    setActionLoading((p) => ({ ...p, [id]: true }));
    setAllTasks((prev) => prev.filter((t) => t.id !== id));
    try {
      await api.deleteTask(id);
      toastRef.current?.success("Task deleted!");
      writeCache(allTasks.filter((t) => t.id !== id));
    } catch (err) {
      setAllTasks(prevRef.current);
      toastRef.current?.error(err.message || "Failed to delete");
    } finally {
      setActionLoading((p) => ({ ...p, [id]: false }));
    }
  };

  const editTask = async (id, updates) => {
    prevRef.current = allTasks;
    setActionLoading((p) => ({ ...p, [id]: true }));
    setAllTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
    );
    try {
      await api.editTask(id, updates);
      toastRef.current?.success("Task updated!");
    } catch (err) {
      setAllTasks(prevRef.current);
      toastRef.current?.error(err.message || "Failed to edit");
    } finally {
      setActionLoading((p) => ({ ...p, [id]: false }));
    }
  };

  const reorderTasks = async (newOrder) => {
    const ids = newOrder.map((t) => t.id);
    const reordered = newOrder.map((t, i) => ({ ...t, position: i }));
    setAllTasks(reordered);
    try {
      await api.reorderTasks(ids);
    } catch (err) {
      toastRef.current?.error(err.message || "Failed to reorder");
      await loadTasks();
    }
  };

  return {
    tasks: filteredTasks,
    filter,
    setFilter,
    sort,
    setSort,
    search,
    setSearch,
    loading,
    actionLoading,
    counts,
    addTask,
    toggleTask,
    deleteTask,
    editTask,
    reorderTasks,
  };
}
