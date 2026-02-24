import { useState, useCallback } from "react";
import TaskItem from "./TaskItem";

const FILTER_EMPTY = {
  all: "📭 No tasks yet. Add one above!",
  pending: "🎉 All tasks are completed!",
  completed: "📋 No completed tasks yet. Keep going!",
};

export default function TaskList({
  tasks,
  filter,
  loading,
  actionLoading,
  onToggle,
  onDelete,
  onEdit,
  onReorder,
}) {
  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);

  const handleDragStart = useCallback((e, idx) => {
    setDragIdx(idx);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", idx);
  }, []);

  const handleDragOver = useCallback((e, idx) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setOverIdx(idx);
  }, []);

  const handleDrop = useCallback(
    (e, dropIdx) => {
      e.preventDefault();
      if (dragIdx === null || dragIdx === dropIdx) return;
      const reordered = [...tasks];
      const [moved] = reordered.splice(dragIdx, 1);
      reordered.splice(dropIdx, 0, moved);
      onReorder(reordered);
      setDragIdx(null);
      setOverIdx(null);
    },
    [dragIdx, tasks, onReorder]
  );

  const handleDragEnd = useCallback(() => {
    setDragIdx(null);
    setOverIdx(null);
  }, []);

  if (loading) {
    return (
      <div className="empty-state" role="status">
        <div className="spinner" />
        Loading tasks…
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="empty-state">{FILTER_EMPTY[filter] || FILTER_EMPTY.all}</div>
    );
  }

  return (
    <ul className="task-list" aria-live="polite" aria-relevant="additions removals">
      {tasks.map((task, idx) => (
        <TaskItem
          key={task.id}
          task={task}
          onToggle={onToggle}
          onDelete={onDelete}
          onEdit={onEdit}
          isLoading={!!actionLoading[task.id]}
          dragHandlers={{
            onDragStart: (e) => handleDragStart(e, idx),
            onDragOver: (e) => handleDragOver(e, idx),
            onDrop: (e) => handleDrop(e, idx),
            onDragEnd: handleDragEnd,
            className:
              dragIdx === idx
                ? "dragging"
                : overIdx === idx
                ? "drag-over"
                : "",
          }}
        />
      ))}
    </ul>
  );
}
