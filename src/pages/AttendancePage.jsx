import { useState } from "react";
import { PageHeader } from "../components/PageHeader";

export function AttendancePage({ currentEmployee, rows }) {
  const [attendanceRows, setAttendanceRows] = useState(rows);
  const [selectedStatus, setSelectedStatus] = useState("Present");
  const visibleRows = attendanceRows.filter((row) => row.status !== "Absent");
  const currentRow = currentEmployee
    ? attendanceRows.find((row) => row.employeeId === currentEmployee.employeeId)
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
      employeeId: currentEmployee.employeeId,
      fullName: currentEmployee.fullName,
      department: currentEmployee.department,
      status: selectedStatus,
      checkIn: now,
      checkOut: "-",
    };

    setAttendanceRows((prev) => {
      const exists = prev.some((row) => row.employeeId === currentEmployee.employeeId);
      if (exists) {
        return prev.map((row) => (row.employeeId === currentEmployee.employeeId ? { ...row, ...newRow } : row));
      }
      return [newRow, ...prev];
    });
  }

  return (
    <>
      <PageHeader
        eyebrow="Daily tracking"
        title="Attendance"
        description="Mark your attendance and view who has checked in today."
      />

      <section className="stats-grid three">
        <article className="stat-card"><span>Present</span><strong>{present}</strong><small>Checked in today</small></article>
        <article className="stat-card"><span>Remote</span><strong>{remote}</strong><small>Working from home</small></article>
        <article className="stat-card"><span>Late</span><strong>{exceptions}</strong><small>Marked after shift start</small></article>
      </section>

      {currentEmployee && (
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
            <button className="primary-button" type="submit">Mark attendance</button>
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
