import { AnalyticsPanel } from "../components/AnalyticsPanel";
import { PageHeader } from "../components/PageHeader";
import { StatCard } from "../components/StatCard";
import { formatDate, formatMoney } from "../lib/employeeUtils";

export function DashboardPage({ analytics, canManage, employee, employeeDashboard }) {
  if (!canManage) {
    return (
      <>
        <PageHeader
          eyebrow="My workspace"
          title="Dashboard"
          description={`Personal work summary for ${employee?.fullName || "your employee profile"}.`}
        />

        <section className="stats-grid">
          <StatCard label="Tasks completed" value={employeeDashboard.tasks[0]?.value || 0} detail="Closed this month" />
          <StatCard label="Tasks in progress" value={employeeDashboard.tasks[1]?.value || 0} detail="Currently assigned" />
          <StatCard label="Leave balance" value={employeeDashboard.leaves.remaining} detail={`${employeeDashboard.leaves.used} used, ${employeeDashboard.leaves.pending} pending`} />
          <StatCard label="Salary roll" value={formatMoney(employee?.salary)} detail="Monthly payout" />
        </section>

        <section className="stats-grid three">
          <StatCard label="Projects completed" value={employeeDashboard.completedProjects} detail={`${employeeDashboard.activeProjects} active project${employeeDashboard.activeProjects === 1 ? "" : "s"}`} />
          <StatCard label="Employee growth" value={`${employeeDashboard.performanceScore}%`} detail="Latest performance score" />
          <StatCard label="Training hours" value={employeeDashboard.trainingHours} detail={`Next review: ${employeeDashboard.nextReview}`} />
        </section>

        <section className="employee-dashboard-grid">
          <article className="panel">
            <div className="panel-heading">
              <h2>My projects</h2>
              <span>Individual progress</span>
            </div>
            <div className="project-list">
              {employeeDashboard.projects.map((project) => (
                <div className="project-row" key={project.name}>
                  <div>
                    <strong>{project.name}</strong>
                    <small>{project.status}</small>
                  </div>
                  <div className="bar-track">
                    <div style={{ width: `${project.progress}%` }} />
                  </div>
                  <span>{project.progress}%</span>
                </div>
              ))}
            </div>
          </article>

          <article className="panel">
            <div className="panel-heading">
              <h2>Growth trend</h2>
              <span>Quarterly progress</span>
            </div>
            <div className="growth-chart compact">
              {employeeDashboard.growth.map((item) => (
                <div className="growth-column" key={item.label}>
                  <div style={{ height: `${item.value}px` }} />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </article>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="A quick read on headcount, payroll, hiring, and team distribution."
      />

      <section className="stats-grid">
        <StatCard label="Employees" value={analytics.totalEmployees} detail={`${analytics.activeDepartments} active departments`} />
        <StatCard label="Average salary" value={formatMoney(analytics.averageSalary)} detail="Across active employees" />
        <StatCard label="Payroll" value={formatMoney(analytics.totalPayroll)} detail="Monthly salary total" />
        <StatCard
          label="Latest hire"
          value={analytics.latestHire?.fullName || "-"}
          detail={analytics.latestHire ? formatDate(analytics.latestHire.dateOfJoining) : "No data"}
        />
      </section>

      <AnalyticsPanel analytics={analytics} />
    </>
  );
}
