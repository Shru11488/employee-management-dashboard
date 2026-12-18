import { useState } from "react";
import { USERS } from "../constants/appConstants";
import { loadEmployees, saveEmployees } from "../services/employeeStorage";
import { validateEmployeePassword } from "../lib/employeeUtils";
import { DEMO_EMPLOYEE_CREDENTIALS } from "../services/demoInitialization";
import {
  applyVerifiedAccountLinks,
  authenticateEmployee,
  createEmployeeAccount,
  loadEmployeeAccounts,
  validateRegistrationEligibility,
} from "../services/employeeAccountStorage";

export function LoginScreen({ onLogin, notice = "" }) {
  const [view, setView] = useState("signin");
  const [signinForm, setSigninForm] = useState({ email: "", password: "" });
  const [signupForm, setSignupForm] = useState({ email: "", employeeId: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submitSignin(event) {
    event.preventDefault();
    if (!signinForm.email.trim() || !signinForm.password) {
      setError("Enter your email and password.");
      return;
    }

    setLoading(true);
    setError("");
    const email = signinForm.email.trim().toLowerCase();
    const adminMatch = USERS.find((user) => user.email === email && user.password === signinForm.password);
    if (adminMatch) {
      onLogin({ email: adminMatch.email, role: "Admin", name: adminMatch.name });
      return;
    }

    let account;
    try {
      account = await authenticateEmployee(email, signinForm.password);
    } catch (error) {
      setLoading(false);
      setError(error instanceof Error ? error.message : "Could not load account data.");
      return;
    }
    if (!account) {
      setLoading(false);
      setError("Invalid email or password");
      return;
    }

    let employees;
    try {
      employees = applyVerifiedAccountLinks(loadEmployees(), loadEmployeeAccounts());
    } catch (error) {
      setLoading(false);
      setError(error instanceof Error ? error.message : "Could not load employee data.");
      return;
    }
    const employee = employees.find((item) =>
      item.employeeId === account.employeeId
      && item.email.trim().toLowerCase() === account.email
      && item.accountStatus === "registered"
      && (item.accountId || item.employeeId) === account.accountId,
    );
    if (!employee) {
      setLoading(false);
      setError("Invalid email or password");
      return;
    }

    onLogin({
      email: employee.email,
      role: "Employee",
      name: employee.fullName,
      employeeId: employee.employeeId,
      accountId: account.accountId,
    });
  }

  async function submitSignup(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!signupForm.email.trim() || !signupForm.employeeId.trim() || !signupForm.password || !signupForm.confirmPassword) {
      setError("All fields are required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signupForm.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    const passwordError = validateEmployeePassword(signupForm.password);
    if (passwordError) {
      setError(passwordError);
      return;
    }
    if (signupForm.password !== signupForm.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    let employees;
    try {
      employees = applyVerifiedAccountLinks(loadEmployees(), loadEmployeeAccounts());
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not load employee data.");
      return;
    }
    const eligibility = validateRegistrationEligibility(
      employees,
      signupForm.email,
      signupForm.employeeId,
    );
    if (!eligibility.eligible) {
      setError(eligibility.message);
      return;
    }

    setLoading(true);
    let result;
    try {
      result = await createEmployeeAccount(
        employees,
        signupForm.email,
        signupForm.employeeId,
        signupForm.password,
      );
    } catch (error) {
      setLoading(false);
      setError(error instanceof Error ? error.message : "Could not create employee account.");
      return;
    }
    setLoading(false);
    if (!result.account) {
      setError(result.message || "Unable to create employee account.");
      return;
    }

    const createdAt = new Date().toISOString();
    const updatedEmployees = employees.map((employee) =>
      employee.employeeId === signupForm.employeeId.trim().toUpperCase()
      && employee.email.trim().toLowerCase() === signupForm.email.trim().toLowerCase()
        ? {
            ...employee,
            accountStatus: "registered",
            accountCreatedAt: createdAt,
            accountId: result.account.accountId,
          }
        : employee,
    );
    try {
      saveEmployees(updatedEmployees);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Account created but employee profile could not be updated.");
      return;
    }
    const registeredEmployee = updatedEmployees.find((employee) =>
      employee.employeeId === signupForm.employeeId.trim().toUpperCase(),
    );
    setSignupForm({ email: "", employeeId: "", password: "", confirmPassword: "" });
    onLogin({
      email: registeredEmployee.email,
      role: "Employee",
      name: registeredEmployee.fullName,
      employeeId: registeredEmployee.employeeId,
      accountId: result.account.accountId,
    }, updatedEmployees, loadEmployeeAccounts());
  }

  return (
    <main className="login-shell">
      <section className="login-panel" aria-label={view === "signin" ? "Sign in" : "Employee sign up"}>
        <div className="login-intro">
          <span className="brand-mark login-brand">EM</span>
          <p className="eyebrow">Employee operations</p>
          <h1>{view === "signin" ? "One workspace for your people and operations." : "Create your employee account."}</h1>
          <p className="login-copy">
            {view === "signin"
              ? "View team records, track attendance, manage leave requests, and review workforce insights."
              : "Use an employee profile already created by your administrator."}
          </p>
          <p className="demo-disclaimer">Frontend demo only. Credentials are browser-local and are not protected by production authentication.</p>
        </div>

        {view === "signin" ? (
          <form className="login-form" onSubmit={submitSignin}>
            <div>
              <p className="eyebrow">Welcome back</p>
              <h2>Sign in to EmployeePro</h2>
            </div>
            {notice && <p className="form-success" role="status">{notice}</p>}
            <div className="demo-access" aria-label="Demo login credentials">
              <strong>Demo logins</strong>
              <span>Admin: admin@company.com / Admin@123</span>
              {DEMO_EMPLOYEE_CREDENTIALS.map((credential) => (
                <span key={credential.employeeId}>
                  {credential.email} / {credential.password}
                </span>
              ))}
            </div>
            {success && <p className="form-success" role="status">{success}</p>}
            <label htmlFor="login-email">
              Email address
              <input
                id="login-email"
                value={signinForm.email}
                onChange={(event) => setSigninForm((prev) => ({ ...prev, email: event.target.value }))}
                type="email"
                autoComplete="email"
                required
                disabled={loading}
              />
            </label>
            <label htmlFor="login-password">
              Password
              <span className="password-field">
                <input
                  id="login-password"
                  value={signinForm.password}
                  onChange={(event) => setSigninForm((prev) => ({ ...prev, password: event.target.value }))}
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </span>
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-button login-button" type="submit" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
            <button
              className="demo-access-toggle"
              type="button"
              onClick={() => {
                setError("");
                setSuccess("");
                setView("signup");
              }}
            >
              Don&apos;t have an account? Create employee account
            </button>
          </form>
        ) : (
          <form className="login-form" onSubmit={submitSignup}>
            <div>
              <p className="eyebrow">Employee registration</p>
              <h2>Create employee account</h2>
            </div>
            <label htmlFor="signup-email">
              Company email
              <input
                id="signup-email"
                value={signupForm.email}
                onChange={(event) => setSignupForm((prev) => ({ ...prev, email: event.target.value }))}
                type="email"
                autoComplete="email"
                required
                disabled={loading}
              />
            </label>
            <label htmlFor="signup-employee-id">
              Employee ID
              <input
                id="signup-employee-id"
                value={signupForm.employeeId}
                onChange={(event) => setSignupForm((prev) => ({ ...prev, employeeId: event.target.value.toUpperCase() }))}
                placeholder="EMP-001"
                autoComplete="off"
                required
                disabled={loading}
              />
            </label>
            <label htmlFor="signup-password">
              Password
              <input
                id="signup-password"
                value={signupForm.password}
                onChange={(event) => setSignupForm((prev) => ({ ...prev, password: event.target.value }))}
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                disabled={loading}
              />
            </label>
            <label htmlFor="signup-confirm-password">
              Confirm password
              <input
                id="signup-confirm-password"
                value={signupForm.confirmPassword}
                onChange={(event) => setSignupForm((prev) => ({ ...prev, confirmPassword: event.target.value }))}
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                disabled={loading}
              />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-button login-button" type="submit" disabled={loading}>
              {loading ? "Creating account..." : "Create Account"}
            </button>
            <button
              className="demo-access-toggle"
              type="button"
              onClick={() => {
                setError("");
                setView("signin");
              }}
            >
              Already have an account? Sign in
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
