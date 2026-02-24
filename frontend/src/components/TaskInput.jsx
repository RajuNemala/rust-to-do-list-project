import { useState } from "react";

export default function TaskInput({ onAdd, addLoading }) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");

  const handleAdd = () => {
    if (!title.trim() || addLoading) return;
    onAdd(title.trim(), priority, dueDate || null);
    setTitle("");
    setPriority("medium");
    setDueDate("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      handleAdd();
    } else if (e.key === "Enter") {
      handleAdd();
    } else if (e.key === "Escape") {
      setTitle("");
    }
  };

  return (
    <div className="input-row">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Enter task… (Enter to add)"
        className="task-input"
        aria-label="New task title"
        disabled={addLoading}
      />

      <select
        value={priority}
        onChange={(e) => setPriority(e.target.value)}
        className="priority-select"
        aria-label="Task priority"
      >
        <option value="low">🟢 Low</option>
        <option value="medium">🟡 Medium</option>
        <option value="high">🔴 High</option>
      </select>

      <input
        type="date"
        value={dueDate}
        onChange={(e) => setDueDate(e.target.value)}
        className="date-input"
        aria-label="Due date"
      />

      <button
        onClick={handleAdd}
        className="btn btn-add"
        disabled={addLoading || !title.trim()}
      >
        {addLoading ? "…" : "Add"}
      </button>
    </div>
  );
}
