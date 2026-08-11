import { DEPARTMENTS } from "../constants/appConstants";

export function DashboardToolbar({ canExport = true, search, department, onSearchChange, onDepartmentChange, onExport }) {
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
      {canExport && <button className="secondary-button" onClick={onExport}>Export CSV</button>}
    </div>
  );
}
