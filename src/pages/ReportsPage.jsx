import { PageHeader } from "../components/PageHeader";
import { formatMoney } from "../lib/employeeUtils";

export function ReportsPage({ analytics, canManage, reportRows, onExport }) {
  return (
    <>
      <PageHeader
        eyebrow="Insights"
        title="Reports"
        description={canManage ? "Department payroll and headcount summaries calculated from current employee records." : "View-only department summaries and payroll insights."}
        action={canManage ? <button className="secondary-button" onClick={onExport}>Export employee CSV</button> : null}
      />

      <section className="stats-grid three">
        <article className="stat-card"><span>Total payroll</span><strong>{formatMoney(analytics.totalPayroll)}</strong><small>Monthly payout</small></article>
        <article className="stat-card"><span>Average salary</span><strong>{formatMoney(analytics.averageSalary)}</strong><small>Employees with salary provided</small></article>
        <article className="stat-card"><span>Departments</span><strong>{analytics.activeDepartments}</strong><small>Currently active</small></article>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <h2>Department report</h2>
          <span>{reportRows.length} departments</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Department</th>
                <th>Headcount</th>
                <th>Payroll</th>
                <th>Average salary</th>
              </tr>
            </thead>
            <tbody>
              {reportRows.map((row) => (
                <tr key={row.department}>
                  <td><strong>{row.department}</strong></td>
                  <td>{row.headcount}</td>
                  <td>{formatMoney(row.payroll)}</td>
                  <td>{formatMoney(row.averageSalary)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
