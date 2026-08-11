export function DepartmentBadge({ department }) {
  return <span className={`dept-badge dept-${department.replace("/", "").toLowerCase()}`}>{department}</span>;
}
