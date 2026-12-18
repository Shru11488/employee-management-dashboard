import { formatDate, formatOptionalValue, getInitials } from "../lib/employeeUtils";
import { DepartmentBadge } from "./DepartmentBadge";

export function EmployeeProfile({ canManage, employee }) {
  if (!employee) {
    return (
      <aside className="profile-panel">
        <div className="empty-state">Select an employee to view the profile.</div>
      </aside>
    );
  }

  return (
    <aside className="profile-panel">
      <div className="profile-head">
        <div className="avatar avatar-lg">{employee.photo ? <img src={employee.photo} alt="" /> : getInitials(employee.fullName)}</div>
        <div>
          <h3>{employee.fullName}</h3>
          <DepartmentBadge department={employee.department} />
        </div>
      </div>

      <div className="detail-list">
        <div><span>Employee ID</span><strong>{employee.employeeId}</strong></div>
        <div><span>Email</span><strong>{employee.email}</strong></div>
        <div><span>Phone</span><strong>{formatOptionalValue(employee.phone)}</strong></div>
        <div><span>Designation</span><strong>{employee.designation}</strong></div>
        {canManage && (
          <>
            <div><span>Joined</span><strong>{formatDate(employee.dateOfJoining)}</strong></div>
            <div><span>Status</span><strong>{employee.status || "Active"}</strong></div>
            <div><span>Account</span><strong>{employee.accountStatus === "registered" ? "Registered" : "Not registered"}</strong></div>
            <div><span>Login email</span><strong>{employee.email}</strong></div>
          </>
        )}
      </div>

    </aside>
  );
}
