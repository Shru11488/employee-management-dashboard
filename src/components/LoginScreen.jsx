import { useState } from "react";
import { EMPLOYEE_DEFAULT_PASSWORD, USERS } from "../constants/appConstants";
import { loadEmployees } from "../services/employeeStorage";

export function LoginScreen({ onLogin }) {
  const [form, setForm] = useState({ email: "admin@company.com", password: "Admin@123" });
  const [error, setError] = useState("");

  function submit(event) {
    event.preventDefault();
    const email = form.email.trim().toLowerCase();
    const adminMatch = USERS.find((user) => user.email === email && user.password === form.password);

    if (adminMatch) {
      onLogin({ email: adminMatch.email, role: adminMatch.role, name: adminMatch.name });
      return;
    }

    const employeeMatch = loadEmployees().find((employee) => employee.email.toLowerCase() === email);

    if (employeeMatch && form.password === EMPLOYEE_DEFAULT_PASSWORD) {
      onLogin({
        email: employeeMatch.email,
        role: "Employee",
        name: employeeMatch.fullName,
        employeeId: employeeMatch.employeeId,
      });
      return;
    }

    if (!adminMatch) {
      setError(`Use admin@company.com / Admin@123 or any employee email / ${EMPLOYEE_DEFAULT_PASSWORD}`);
      return;
    }
  }

  return (
    <main className="login-shell">
      <section className="login-panel" aria-label="Employee management login">
        <div>
          <p className="eyebrow">Employee ops dashboard</p>
          <h1>Manage people, payroll, and team insights in one place.</h1>
          <p className="login-copy">
            Admins can add employees, and each saved employee can sign in with their company email.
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
