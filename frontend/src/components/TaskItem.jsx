import { useState } from "react";

const PRIORITY_COLORS = {
  high: "priority-high",
  medium: "priority-medium",
  low: "priority-low",
};

export default function TaskItem({
  task,
  onToggle,
  onDelete,
  onEdit,
  isLoading,
  dragHandlers,
}) {
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editPriority, setEditPriority] = useState(task.priority);
  const [editDueDate, setEditDueDate] = useState(task.due_date || "");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSave = () => {
    if (!editTitle.trim()) return;
    const updates = {};
    if (editTitle.trim() !== task.title) updates.title = editTitle.trim();
    if (editPriority !== task.priority) updates.priority = editPriority;
    if (editDueDate !== (task.due_date || "")) updates.due_date = editDueDate;
    if (Object.keys(updates).length > 0) onEdit(task.id, updates);
    setEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSave();
    if (e.key === "Escape") setEditing(false);
  };

  const handleDelete = () => {
    if (confirmDelete) {
      onDelete(task.id);
      setConfirmDelete(false);
    } else {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
    }
  };

  const startEdit = () => {
    setEditTitle(task.title);
    setEditPriority(task.priority);
    setEditDueDate(task.due_date || "");
    setEditing(true);
  };

  /* ── Editing Mode ─────────────────────────── */
  if (editing) {
    return (
      <li className="task-item editing">
        <div className="edit-form">
          <input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            className="edit-input"
            autoFocus
            aria-label="Edit task title"
          />
          <div className="edit-row">
            <select
              value={editPriority}
              onChange={(e) => setEditPriority(e.target.value)}
              className="priority-select small"
              aria-label="Edit priority"
            >
              <option value="low">🟢 Low</option>
              <option value="medium">🟡 Medium</option>
              <option value="high">🔴 High</option>
            </select>
            <input
              type="date"
              value={editDueDate}
              onChange={(e) => setEditDueDate(e.target.value)}
              className="date-input small"
              aria-label="Edit due date"
            />
            <button onClick={handleSave} className="btn btn-icon" title="Save">
              💾
            </button>
            <button
              onClick={() => setEditing(false)}
              className="btn btn-icon"
              title="Cancel"
            >
              ✕
            </button>
          </div>
        </div>
      </li>
    );
  }

  /* ── Normal Mode ──────────────────────────── */
  const isOverdue =
    task.due_date && !task.completed && task.due_date < new Date().toISOString().slice(0, 10);

  return (
    <li
      className={`task-item ${PRIORITY_COLORS[task.priority] || ""} ${
        isLoading ? "loading" : ""
      } ${isOverdue ? "overdue" : ""}`}
      draggable
      {...dragHandlers}
    >
      <span className="drag-handle" aria-hidden="true">
        ⠿
      </span>

      <span className={`task-title ${task.completed ? "completed" : ""}`}>
        {task.completed ? "✅" : "⏳"} {task.title}
      </span>

      {task.due_date && (
        <span className={`due-badge ${isOverdue ? "overdue" : ""}`}>
          📅 {task.due_date}
        </span>
      )}

      <div className="actions">
        <button
          onClick={() => onToggle(task.id)}
          className="btn btn-icon"
          title={task.completed ? "Mark pending" : "Mark complete"}
          disabled={isLoading}
        >
          {task.completed ? "↩" : "✔"}
        </button>
        <button
          onClick={startEdit}
          className="btn btn-icon"
          title="Edit"
          disabled={isLoading}
        >
          ✏️
        </button>
        <button
          onClick={handleDelete}
          className={`btn btn-icon ${confirmDelete ? "btn-confirm-delete" : "btn-delete"}`}
          title={confirmDelete ? "Click again to confirm" : "Delete"}
          disabled={isLoading}
        >
          {confirmDelete ? "⚠️" : "🗑"}
        </button>
      </div>
    </li>
  );
}
