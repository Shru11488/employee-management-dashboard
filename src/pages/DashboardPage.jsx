import { AnalyticsPanel } from "../components/AnalyticsPanel";
import { PageHeader } from "../components/PageHeader";
import { StatCard } from "../components/StatCard";
import { formatMoney } from "../lib/employeeUtils";

export function DashboardPage({ analytics, canManage, employee, employeeDashboard, leaveRequests = [], attendanceRows = [], registeredAccountCount = 0, unregisteredEmployeeCount = 0, pendingLeaveCount = 0, taskMetrics }) {
  if (!canManage) {
    const ownAttendance = attendanceRows.filter((row) => row.employeeId === employee?.employeeId);
    const ownLeaves = leaveRequests.filter((request) => request.employeeId === employee?.employeeId);
    const today = new Date();
    const currentAttendance = ownAttendance[0];
    return (
      <>
        <PageHeader
          eyebrow="My workspace"
          title={`Good ${today.getHours() < 12 ? "morning" : today.getHours() < 18 ? "afternoon" : "evening"}, ${employee?.fullName?.split(" ")[0] || "Employee"}`}
          description={`${today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })} · ${employee?.department || "Department"} · ${employee?.designation || "Designation"}`}
        />

        <section className="stats-grid">
          <StatCard label="Today's attendance" value={currentAttendance?.status || "Not marked"} detail={currentAttendance ? `${currentAttendance.checkIn} · ${currentAttendance.checkOut}` : "Check in from My Attendance"} />
          <StatCard label="Leave balance" value={employeeDashboard.leaves.remaining ?? "Not configured"} detail={`${employeeDashboard.leaves.used} used, ${employeeDashboard.leaves.pending} pending`} />
          <StatCard label="Pending leave" value={ownLeaves.filter((request) => request.status === "Pending").length} detail="Requests awaiting review" />
          <StatCard label="Department" value={employee?.department || "-"} detail={employee?.designation || "Employee"} />
        </section>

        <section className="stats-grid task-dashboard-metrics">
          <StatCard label="My total tasks" value={taskMetrics.total} detail="Assigned tasks" />
          <StatCard label="Completed tasks" value={taskMetrics.Completed} detail={`${taskMetrics.completionPercentage}% complete`} />
          <StatCard label="Pending tasks" value={taskMetrics["To Do"]} detail="To Do" />
          <StatCard label="In-progress tasks" value={taskMetrics["In Progress"]} detail="Currently active" />
          <StatCard label="Overdue tasks" value={taskMetrics.overdue} detail="Past due, not completed" />
        </section>

        <div className="employee-dashboard-grid">
          <section className="panel">
            <div className="panel-heading"><h2>Recent attendance</h2><span>{ownAttendance.length} records</span></div>
            {ownAttendance.length ? (
              <div className="compact-list">
                {ownAttendance.slice(0, 5).map((row) => (
                  <div className="compact-list-row" key={row.id}>
                    <div><strong>{row.status}</strong><small>{row.checkIn} - {row.checkOut}</small></div>
                    <span className={`status-pill status-${row.status.toLowerCase().replaceAll(" ", "-")}`}>{row.status}</span>
                  </div>
                ))}
              </div>
            ) : <div className="empty-state">No attendance records have been saved.</div>}
          </section>
          <section className="panel">
            <div className="panel-heading"><h2>Recent leave requests</h2><span>{ownLeaves.length} requests</span></div>
            {ownLeaves.length ? (
              <div className="compact-list">
                {ownLeaves.slice(0, 5).map((request) => (
                  <div className="compact-list-row" key={request.id}>
                    <div><strong>{request.type}</strong><small>{request.from} to {request.to}</small></div>
                    <span className={`status-pill status-${request.status.toLowerCase()}`}>{request.status}</span>
                  </div>
                ))}
              </div>
            ) : <div className="empty-state">You have not submitted a leave request.</div>}
          </section>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="A quick read on workforce, payroll, attendance, leave, and task progress."
      />

      <section className="stats-grid">
        <StatCard label="Total employees" value={analytics.totalEmployees} detail={`${analytics.activeEmployees} active employees`} />
        <StatCard label="Today&apos;s attendance" value={attendanceRows.filter((row) => row.status !== "Absent").length} detail={`${attendanceRows.filter((row) => row.status === "Present").length} present · ${attendanceRows.filter((row) => row.status === "Late").length} late`} />
        <StatCard label="Registered accounts" value={registeredAccountCount} detail={`${unregisteredEmployeeCount} employees not registered`} />
        <StatCard label="Pending leave" value={pendingLeaveCount} detail="Awaiting admin review" />
        <StatCard label="Monthly payroll" value={formatMoney(analytics.totalPayroll)} detail="From employee records" />
      </section>

      <section className="stats-grid task-dashboard-metrics">
        <StatCard label="Total tasks" value={taskMetrics.total} detail="Saved assignments" />
        <StatCard label="To Do" value={taskMetrics["To Do"]} detail="Not yet started" />
        <StatCard label="In Progress" value={taskMetrics["In Progress"]} detail="Being worked on" />
        <StatCard label="Blocked" value={taskMetrics.Blocked} detail="Needs attention" />
        <StatCard label="Completed" value={taskMetrics.Completed} detail={`${taskMetrics.completionPercentage}% complete`} />
        <StatCard label="Overdue tasks" value={taskMetrics.overdue} detail="Past due, not completed" />
        <StatCard label="Unanswered queries" value={taskMetrics.unansweredQueries} detail="Awaiting Admin reply" />
      </section>

      <AnalyticsPanel analytics={analytics} />
    </>
  );
}
