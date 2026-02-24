import { useEffect } from "react";
import "./App.css";
import { useTasks } from "./hooks/useTasks";
import { useToast } from "./hooks/useToast";
import { useTheme } from "./hooks/useTheme";
import TaskInput from "./components/TaskInput";
import FilterBar from "./components/FilterBar";
import SortBar from "./components/SortBar";
import SearchBar from "./components/SearchBar";
import TaskList from "./components/TaskList";
import Toast from "./components/Toast";
import ThemeToggle from "./components/ThemeToggle";

function App() {
  const toast = useToast();
  const { theme, toggleTheme } = useTheme();

  const {
    tasks,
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
  } = useTasks(toast);

  /* ── Global keyboard shortcuts ──────────────── */
  useEffect(() => {
    const handler = (e) => {
      // Ctrl+K → focus search
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        document.querySelector(".search-input")?.focus();
      }
      // Ctrl+N → focus new task input
      if ((e.ctrlKey || e.metaKey) && e.key === "n") {
        e.preventDefault();
        document.querySelector(".task-input")?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div className="container">
      <header className="app-header">
        <h1 className="app-title">📝 To-Do App</h1>
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
      </header>

      <Toast toasts={toast.toasts} onDismiss={toast.removeToast} />

      <TaskInput onAdd={addTask} addLoading={actionLoading.add} />

      <SearchBar value={search} onChange={setSearch} />

      <div className="toolbar">
        <FilterBar current={filter} onChange={setFilter} counts={counts} />
        <SortBar current={sort} onChange={setSort} />
      </div>

      <TaskList
        tasks={tasks}
        filter={filter}
        loading={loading}
        actionLoading={actionLoading}
        onToggle={toggleTask}
        onDelete={deleteTask}
        onEdit={editTask}
        onReorder={reorderTasks}
      />

      <footer className="app-footer">
        <span>
          {counts.all} task{counts.all !== 1 ? "s" : ""} · {counts.pending}{" "}
          pending · {counts.completed} done
        </span>
        <kbd className="shortcut-hint">Ctrl+K search · Ctrl+N new</kbd>
      </footer>
    </div>
  );
}

export default App;
