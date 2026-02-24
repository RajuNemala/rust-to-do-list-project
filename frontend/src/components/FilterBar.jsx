export default function FilterBar({ current, onChange, counts }) {
  const filters = [
    { key: "all", label: "All" },
    { key: "pending", label: "Pending" },
    { key: "completed", label: "Completed" },
  ];

  return (
    <div className="filter-bar" role="group" aria-label="Filter tasks">
      {filters.map(({ key, label }) => (
        <button
          key={key}
          onClick={() => onChange(key)}
          className={`btn btn-filter ${current === key ? "active" : ""}`}
        >
          {label}
          {counts[key] !== undefined && (
            <span className="badge">{counts[key]}</span>
          )}
        </button>
      ))}
    </div>
  );
}
