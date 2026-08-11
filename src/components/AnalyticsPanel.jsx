import { formatMoney } from "../lib/employeeUtils";

export function AnalyticsPanel({ analytics }) {
  const maxDepartment = Math.max(...analytics.departmentRows.map((item) => item.count), 1);
  const maxMonth = Math.max(...analytics.growthRows.map((item) => item.count), 1);

  return (
    <section className="analytics-grid" aria-label="Dashboard analytics">
      <article className="panel">
        <div className="panel-heading">
          <h2>Department distribution</h2>
          <span>{analytics.totalEmployees} employees</span>
        </div>
        <div className="bar-list">
          {analytics.departmentRows.map((item) => (
            <div className="bar-row" key={item.department}>
              <span>{item.department}</span>
              <div className="bar-track">
                <div style={{ width: `${(item.count / maxDepartment) * 100}%` }} />
              </div>
              <strong>{item.count}</strong>
            </div>
          ))}
        </div>
      </article>

      <article className="panel">
        <div className="panel-heading">
          <h2>Salary overview</h2>
          <span>{formatMoney(analytics.totalPayroll)} payroll</span>
        </div>
        <div className="salary-meter">
          <div>
            <span>Lowest</span>
            <strong>{formatMoney(analytics.minSalary)}</strong>
          </div>
          <div>
            <span>Average</span>
            <strong>{formatMoney(analytics.averageSalary)}</strong>
          </div>
          <div>
            <span>Highest</span>
            <strong>{formatMoney(analytics.maxSalary)}</strong>
          </div>
        </div>
      </article>

      <article className="panel">
        <div className="panel-heading">
          <h2>Employee growth</h2>
          <span>Last joining months</span>
        </div>
        <div className="growth-chart">
          {analytics.growthRows.map((item) => (
            <div className="growth-column" key={item.label}>
              <div style={{ height: `${36 + (item.count / maxMonth) * 88}px` }} />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}
