export default function SortBar({ current, onChange }) {
  const options = [
    { value: "position", label: "Manual" },
    { value: "created_at", label: "Created" },
    { value: "due_date", label: "Due Date" },
    { value: "priority", label: "Priority" },
  ];

  return (
    <div className="sort-bar">
      <label htmlFor="sort-select" className="sort-label">
        Sort:
      </label>
      <select
        id="sort-select"
        value={current}
        onChange={(e) => onChange(e.target.value)}
        className="sort-select"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
