import { formatDate, formatMoney, formatOptionalValue, getInitials } from "../lib/employeeUtils";
import { DepartmentBadge } from "./DepartmentBadge";

const TABLE_COLUMNS = [
  ["employeeId", "Emp ID"],
  ["fullName", "Name"],
  ["department", "Department"],
  ["designation", "Designation"],
];

export function EmployeeTable({ employees, canManage, sort, onSort, onEdit, onDelete, onSelect }) {
  const tableColumns = canManage ? [...TABLE_COLUMNS, ["dateOfJoining", "Joined"], ["salary", "Salary"]] : TABLE_COLUMNS;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {tableColumns.map(([key, label]) => (
              <th key={key}>
                <button className="sort-button" onClick={() => onSort(key)}>
                  {label} {sort.key === key ? (sort.direction === "asc" ? "up" : "down") : ""}
                </button>
              </th>
            ))}
            <th>Contact</th>
            <th>Status</th>
            {canManage && <th>Account</th>}
            {canManage && <th className="actions-col">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {employees.map((employee) => (
            <tr key={employee.id} onClick={() => onSelect?.(employee)}>
              <td><code>{employee.employeeId}</code></td>
              <td>
                <div className="person-cell">
                  <div className="avatar">{employee.photo ? <img src={employee.photo} alt="" /> : getInitials(employee.fullName)}</div>
                  <strong>{employee.fullName}</strong>
                </div>
              </td>
              <td><DepartmentBadge department={employee.department} /></td>
              <td>{employee.designation}</td>
              {canManage && (
                <>
                  <td>{formatDate(employee.dateOfJoining)}</td>
                  <td>{formatMoney(employee.salary)}</td>
                </>
              )}
              <td>
                <span className="muted">{employee.email}</span>
                <small>{formatOptionalValue(employee.phone)}</small>
              </td>
              <td>
                <span className={`status-pill ${employee.status === "Inactive" ? "status-late" : "status-present"}`}>
                  {employee.status || "Active"}
                </span>
              </td>
              {canManage && (
                <td>
                  <span className={`status-pill ${employee.accountStatus === "registered" ? "status-present" : employee.accountStatus === "conflict" ? "status-late" : "status-pending"}`}>
                    {employee.accountStatus === "registered" ? "Registered" : employee.accountStatus === "conflict" ? "Identity conflict" : "Not registered"}
                  </span>
                </td>
              )}
              {canManage && (
                <td>
                  <div className="row-actions">
                    <button className="icon-button" onClick={() => onEdit(employee)} aria-label={`Edit ${employee.fullName}`}>Edit</button>
                    <button className="icon-button danger" onClick={() => onDelete(employee)} aria-label={`Delete ${employee.fullName}`}>Del</button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
