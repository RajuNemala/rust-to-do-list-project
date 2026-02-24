const API = process.env.REACT_APP_API_URL || "";

async function request(url, options = {}) {
  const res = await fetch(url, options);

  if (!res.ok) {
    let msg;
    try {
      const body = await res.json();
      msg = body.error || body.message || `HTTP ${res.status}`;
    } catch {
      msg = (await res.text().catch(() => "")) || `HTTP ${res.status}`;
    }
    throw new Error(msg);
  }

  if (res.status === 204) return null;
  return res.json();
}

/* ── Tasks ───────────────────────────────────────────────── */

export async function fetchTasks(params = {}) {
  const qs = new URLSearchParams();
  if (params.status && params.status !== "all") qs.set("status", params.status);
  if (params.sort) qs.set("sort", params.sort);
  if (params.search) qs.set("search", params.search);
  if (params.page) qs.set("page", params.page);
  if (params.limit) qs.set("limit", params.limit);
  const query = qs.toString();
  return request(`${API}${query ? `?${query}` : ""}`);
}

export async function createTask(title, priority, dueDate) {
  return request(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title,
      priority,
      due_date: dueDate || null,
    }),
  });
}

export async function toggleTask(id) {
  return request(`${API}/${id}`, { method: "PUT" });
}

export async function deleteTask(id) {
  return request(`${API}/${id}`, { method: "DELETE" });
}

export async function editTask(id, updates) {
  return request(`${API}/${id}/edit`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
}

export async function reorderTasks(taskIds) {
  return request(`${API}/reorder`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ task_ids: taskIds }),
  });
}
