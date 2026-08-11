import { useState } from "react";
import { USERS } from "../constants/appConstants";

export function LoginScreen({ onLogin }) {
  const [form, setForm] = useState({ email: "admin@company.com", password: "Admin@123" });
  const [error, setError] = useState("");

  function submit(event) {
    event.preventDefault();
    const match = USERS.find((user) => user.email === form.email && user.password === form.password);

    if (!match) {
      setError("Use admin@company.com / Admin@123 or aarav@company.com / Employee@123");
      return;
    }

    onLogin({ email: match.email, role: match.role, name: match.name, employeeId: match.employeeId });
  }

  return (
    <main className="login-shell">
      <section className="login-panel" aria-label="Employee management login">
        <div>
          <p className="eyebrow">Employee ops dashboard</p>
          <h1>Manage people, payroll, and team insights in one place.</h1>
          <p className="login-copy">
            Portfolio-ready workflows with role-based dashboards, attendance, leave, reports, and employee privacy.
          </p>
        </div>

        <form className="login-form" onSubmit={submit}>
          <label>
            Email
            <input
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              type="email"
            />
          </label>
          <label>
            Password
            <input
              value={form.password}
              onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
              type="password"
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button className="primary-button" type="submit">Sign in</button>
        </form>
      </section>
    </main>
  );
}
