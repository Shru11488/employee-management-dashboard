import { formatDate, formatMoney, getInitials } from "../lib/employeeUtils";
import { EMPLOYEE_DEFAULT_PASSWORD } from "../constants/appConstants";
import { DepartmentBadge } from "./DepartmentBadge";

export function EmployeeProfile({ canManage, employee }) {
  if (!employee) {
    return (
      <aside className="profile-panel">
        <div className="empty-state">Select an employee to view the profile.</div>
      </aside>
    );
  }

  const salaryHistory = [
    { label: "Current", value: employee.salary },
    { label: "Last review", value: Math.round(employee.salary * 0.92) },
    { label: "Joining", value: Math.round(employee.salary * 0.78) },
  ];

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
        <div><span>Phone</span><strong>{employee.phone}</strong></div>
        <div><span>Designation</span><strong>{employee.designation}</strong></div>
        {canManage && (
          <>
            <div><span>Joined</span><strong>{formatDate(employee.dateOfJoining)}</strong></div>
            <div><span>Status</span><strong>Active</strong></div>
            <div><span>Login email</span><strong>{employee.email}</strong></div>
            <div><span>Login password</span><strong>{EMPLOYEE_DEFAULT_PASSWORD}</strong></div>
          </>
        )}
      </div>

      {canManage && (
        <>
          <div className="mini-section">
            <h4>Salary history</h4>
            {salaryHistory.map((item) => (
              <div className="timeline-row" key={item.label}>
                <span>{item.label}</span>
                <strong>{formatMoney(item.value)}</strong>
              </div>
            ))}
          </div>

          <div className="mini-section">
            <h4>Documents</h4>
            <div className="document-row">Offer letter <span>Ready</span></div>
            <div className="document-row">ID proof <span>Pending upload</span></div>
          </div>
        </>
      )}
    </aside>
  );
}
