import { DEPARTMENTS } from "../constants/appConstants";

export function DashboardToolbar({ canExport = true, search, department, status, onSearchChange, onDepartmentChange, onStatusChange, onExport }) {
  return (
    <div className="toolbar">
      <div className="search-box">
        <span>Search</span>
        <input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Name, email, employee ID, role..."
        />
      </div>
      <select value={department} onChange={(event) => onDepartmentChange(event.target.value)}>
        <option value="All">All departments</option>
        {DEPARTMENTS.map((dept) => <option key={dept}>{dept}</option>)}
      </select>
      <select value={status} onChange={(event) => onStatusChange(event.target.value)} aria-label="Filter by status">
        <option value="All">All statuses</option>
        <option value="Active">Active</option>
        <option value="Inactive">Inactive</option>
      </select>
      {canExport && <button className="secondary-button" onClick={onExport}>Export CSV</button>}
    </div>
  );
}
