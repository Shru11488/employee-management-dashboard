import { useState } from "react";
import { PageHeader } from "../components/PageHeader";

export function AttendancePage({ currentEmployee, rows, canManage, onRowsChange }) {
  const [selectedStatus, setSelectedStatus] = useState("Present");
  const visibleRows = (canManage ? rows : rows.filter((row) => row.employeeId === currentEmployee?.employeeId))
    .filter((row) => row.status !== "Absent");
  const currentRow = currentEmployee
    ? rows.find((row) => row.employeeId === currentEmployee.employeeId)
    : null;
  const present = visibleRows.filter((row) => row.status === "Present").length;
  const remote = visibleRows.filter((row) => row.status === "Remote").length;
  const exceptions = visibleRows.filter((row) => row.status === "Late").length;

  function markAttendance(event) {
    event.preventDefault();
    if (!currentEmployee) return;

    const now = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    const newRow = {
      id: `${currentEmployee.id}-attendance`,
      date: new Date().toISOString().slice(0, 10),
      employeeId: currentEmployee.employeeId,
      fullName: currentEmployee.fullName,
      department: currentEmployee.department,
      status: selectedStatus,
      checkIn: now,
      checkOut: "-",
    };

    const exists = rows.some((row) => row.employeeId === currentEmployee.employeeId);
    const next = exists
      ? rows.map((row) => (row.employeeId === currentEmployee.employeeId ? { ...row, ...newRow } : row))
      : [newRow, ...rows];
    onRowsChange(next);
  }

  function checkOut() {
    if (!currentEmployee) return;
    const now = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    const next = rows.map((row) =>
      row.employeeId === currentEmployee.employeeId ? { ...row, checkOut: now } : row,
    );
    onRowsChange(next);
  }

  return (
    <>
      <PageHeader
        eyebrow="Daily tracking"
        title="Attendance"
        description={canManage ? "View stored attendance records across the workforce." : "Mark and review your personal attendance."}
      />

      <section className="stats-grid three">
        <article className="stat-card"><span>Present</span><strong>{present}</strong><small>Checked in today</small></article>
        <article className="stat-card"><span>Remote</span><strong>{remote}</strong><small>Working from home</small></article>
        <article className="stat-card"><span>Late</span><strong>{exceptions}</strong><small>Marked after shift start</small></article>
      </section>

      {currentEmployee && !canManage && (
        <section className="panel attendance-marker">
          <div>
            <div className="panel-heading compact-heading">
              <h2>My attendance</h2>
              <span>{currentRow ? `Current status: ${currentRow.status}` : "Not marked yet"}</span>
            </div>
            <small>{currentEmployee.fullName} - {currentEmployee.employeeId}</small>
          </div>
          <form className="attendance-form" onSubmit={markAttendance}>
            <select value={selectedStatus} onChange={(event) => setSelectedStatus(event.target.value)}>
              <option>Present</option>
              <option>Remote</option>
              <option>Late</option>
            </select>
            <button className="primary-button" type="submit">{currentRow ? "Update check-in" : "Check in"}</button>
            {currentRow && <button className="secondary-button" type="button" onClick={checkOut}>Check out</button>}
          </form>
        </section>
      )}

      <section className="panel">
        <div className="panel-heading">
          <h2>Marked attendance today</h2>
          <span>{visibleRows.length} records</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Employee</th>
                <th>Department</th>
                <th>Status</th>
                <th>Check in</th>
                <th>Check out</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={row.id}>
                  <td>{row.date || "-"}</td>
                  <td><strong>{row.fullName}</strong><small>{row.employeeId}</small></td>
                  <td>{row.department}</td>
                  <td><span className={`status-pill status-${row.status.toLowerCase().replaceAll(" ", "-")}`}>{row.status}</span></td>
                  <td>{row.checkIn}</td>
                  <td>{row.checkOut}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
