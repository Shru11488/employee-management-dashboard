import { formatDate, formatOptionalValue, getInitials } from "../lib/employeeUtils";

export function EmployeeProfilePage({ employee }) {
  if (!employee) {
    return <div className="empty-state">Your employee profile could not be found.</div>;
  }

  return (
    <div className="employee-profile-layout">
      <section className="panel profile-hero">
        <div className="avatar avatar-xl">{employee.photo ? <img src={employee.photo} alt="" /> : getInitials(employee.fullName)}</div>
        <div>
          <p className="eyebrow">Employee profile</p>
          <h2>{employee.fullName}</h2>
          <span>{employee.designation} · {employee.department}</span>
        </div>
      </section>

      <section className="profile-detail-grid">
        <article className="panel">
          <div className="panel-heading"><h2>Personal details</h2><span>HR-managed information</span></div>
          <div className="detail-list">
            <div><span>Name</span><strong>{employee.fullName}</strong></div>
            <div><span>Employee ID</span><strong>{employee.employeeId}</strong></div>
            <div><span>Company email</span><strong>{employee.email}</strong></div>
            <div><span>Phone</span><strong>{formatOptionalValue(employee.phone)}</strong></div>
          </div>
        </article>
        <article className="panel">
          <div className="panel-heading"><h2>Employment</h2><span>Account details</span></div>
          <div className="detail-list">
            <div><span>Department</span><strong>{employee.department}</strong></div>
            <div><span>Designation</span><strong>{employee.designation}</strong></div>
            <div><span>Joining date</span><strong>{formatDate(employee.dateOfJoining)}</strong></div>
            <div><span>Employment status</span><strong>{employee.status || "Active"}</strong></div>
          </div>
        </article>
      </section>
    </div>
  );
}
