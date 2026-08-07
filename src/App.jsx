import { useState, useReducer, useEffect } from "react";

const PER_PAGE = 5;
const DEPTS = ["Frontend","Backend","UI/UX","QA","HR","Sales","Marketing"];
const DC = {
  Frontend:  {bg:"#E6F1FB",tx:"#0C447C",dot:"#378ADD"},
  Backend:   {bg:"#EEEDFE",tx:"#3C3489",dot:"#7F77DD"},
  "UI/UX":   {bg:"#FBEAF0",tx:"#72243E",dot:"#D4537E"},
  QA:        {bg:"#FAEEDA",tx:"#854F0B",dot:"#EF9F27"},
  HR:        {bg:"#E1F5EE",tx:"#085041",dot:"#1D9E75"},
  Sales:     {bg:"#FAECE7",tx:"#712B13",dot:"#D85A30"},
  Marketing: {bg:"#EAF3DE",tx:"#27500A",dot:"#639922"},
};

// src/data/employees.json (seed data)
const SEED = [
  {id:1,fullName:"Aarav Sharma",email:"aarav@company.com",phone:"9876543210",employeeId:"EMP-001",department:"Frontend",designation:"React Developer",dateOfJoining:"2025-05-10",salary:25000},
  {id:2,fullName:"Sneha Patil",email:"sneha@company.com",phone:"8765432109",employeeId:"EMP-002",department:"Backend",designation:"Node Developer",dateOfJoining:"2025-04-18",salary:30000},
  {id:3,fullName:"Rahul Mehta",email:"rahul@company.com",phone:"7654321098",employeeId:"EMP-003",department:"UI/UX",designation:"UI Designer",dateOfJoining:"2025-03-15",salary:28000},
  {id:4,fullName:"Priya Nair",email:"priya@company.com",phone:"9123456780",employeeId:"EMP-004",department:"QA",designation:"QA Engineer",dateOfJoining:"2025-02-20",salary:22000},
  {id:5,fullName:"Kiran Kumar",email:"kiran@company.com",phone:"8234567891",employeeId:"EMP-005",department:"HR",designation:"HR Manager",dateOfJoining:"2024-12-01",salary:35000},
  {id:6,fullName:"Anjali Singh",email:"anjali@company.com",phone:"7345678902",employeeId:"EMP-006",department:"Sales",designation:"Sales Executive",dateOfJoining:"2024-11-10",salary:20000},
  {id:7,fullName:"Dev Joshi",email:"dev@company.com",phone:"9456789013",employeeId:"EMP-007",department:"Marketing",designation:"Marketing Lead",dateOfJoining:"2024-10-05",salary:32000},
  {id:8,fullName:"Meera Reddy",email:"meera@company.com",phone:"8567890124",employeeId:"EMP-008",department:"Frontend",designation:"Vue Developer",dateOfJoining:"2024-09-15",salary:27000},
  {id:9,fullName:"Siddharth Rao",email:"siddharth@company.com",phone:"7678901235",employeeId:"EMP-009",department:"Backend",designation:"Python Developer",dateOfJoining:"2024-08-20",salary:33000},
  {id:10,fullName:"Nidhi Iyer",email:"nidhi@company.com",phone:"9789012346",employeeId:"EMP-010",department:"QA",designation:"Test Analyst",dateOfJoining:"2024-07-12",salary:21000},
  {id:11,fullName:"Arjun Patel",email:"arjun@company.com",phone:"8890123457",employeeId:"EMP-011",department:"UI/UX",designation:"UX Researcher",dateOfJoining:"2024-06-01",salary:29000},
  {id:12,fullName:"Kavita Sharma",email:"kavita@company.com",phone:"7901234568",employeeId:"EMP-012",department:"HR",designation:"Recruiter",dateOfJoining:"2024-05-22",salary:24000},
];

// src/schemas/employeeSchema.ts — Zod validation equivalent
function validateForm(d, isEdit = false) {
  const e = {};
  if (!d.fullName?.trim()) e.fullName = "Full name is required";
  else if (d.fullName.trim().length < 3) e.fullName = "Minimum 3 characters";
  else if (!/^[A-Za-z\s]+$/.test(d.fullName.trim())) e.fullName = "Only alphabets and spaces allowed";

  if (!d.email?.trim()) e.email = "Email is required";
  else if (!/^[a-zA-Z0-9._%+-]+@company\.com$/.test(d.email)) e.email = "Must be user@company.com";

  if (!d.phone?.trim()) e.phone = "Phone is required";
  else if (!/^[6-9]\d{9}$/.test(d.phone)) e.phone = "10 digits, must start with 6–9";

  if (!d.employeeId?.trim()) e.employeeId = "Employee ID is required";
  else if (!/^EMP-\d{3}$/.test(d.employeeId)) e.employeeId = "Format must be EMP-001";

  if (!d.department) e.department = "Please select a department";

  if (!d.designation?.trim()) e.designation = "Designation is required";
  else if (d.designation.trim().length < 2) e.designation = "Minimum 2 characters";

  if (!d.dateOfJoining) e.dateOfJoining = "Date of joining is required";
  else {
    const today = new Date(); today.setHours(0,0,0,0);
    if (new Date(d.dateOfJoining) > today) e.dateOfJoining = "Cannot be a future date";
  }

  const sal = Number(d.salary);
  if (d.salary === "" || d.salary == null) e.salary = "Salary is required";
  else if (isNaN(sal)) e.salary = "Must be a valid number";
  else if (sal < 10000) e.salary = "Minimum ₹10,000";
  else if (sal > 200000) e.salary = "Maximum ₹2,00,000";

  if (!isEdit) {
    if (!d.password) e.password = "Password is required";
    else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/.test(d.password))
      e.password = "Min 8 chars: uppercase, lowercase, number, special char";
    if (!d.confirmPassword) e.confirmPassword = "Please confirm your password";
    else if (d.password !== d.confirmPassword) e.confirmPassword = "Passwords do not match";
  }
  return e;
}

// src/redux/employeeSlice.ts — Redux Toolkit slice equivalent
const initState = { employees: [], loading: false, error: null };
function empReducer(state, action) {
  switch (action.type) {
    case "SET_EMPLOYEES":   return { ...state, employees: action.payload, loading: false };
    case "ADD_EMPLOYEE":    return { ...state, employees: [...state.employees, action.payload] };
    case "UPDATE_EMPLOYEE": return { ...state, employees: state.employees.map(e => e.id === action.payload.id ? action.payload : e) };
    case "DELETE_EMPLOYEE": return { ...state, employees: state.employees.filter(e => e.id !== action.payload) };
    case "SET_LOADING":     return { ...state, loading: action.payload };
    case "SET_ERROR":       return { ...state, error: action.payload };
    default:                return state;
  }
}

// Department badge — signature design element with colored dot per dept
function DeptBadge({ dept }) {
  const c = DC[dept] || { bg:"#F1EFE8", tx:"#444441", dot:"#888780" };
  return (
    <span style={{
      background: c.bg, color: c.tx,
      padding: "3px 9px", borderRadius: 999, fontSize: 11, fontWeight: 500,
      display: "inline-flex", alignItems: "center", gap: 5, whiteSpace: "nowrap",
    }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: c.dot, flexShrink: 0 }} />
      {dept}
    </span>
  );
}

// Form field wrapper with label + error/hint
function FF({ label, error, hint, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <label style={{ fontSize: 12, fontWeight: 500, color: "#374151" }}>{label}</label>
      {children}
      {error
        ? <span style={{ fontSize: 11, color: "#B91C1C", display: "flex", alignItems: "center", gap: 3 }}>⚠ {error}</span>
        : hint
          ? <span style={{ fontSize: 11, color: "#9CA3AF" }}>{hint}</span>
          : null}
    </div>
  );
}

// Employee add/edit form (React Hook Form + Zod resolver equivalent)
function EmployeeForm({ editEmp, employees, onSave, onCancel }) {
  const isEdit = !!editEmp;
  const blank = { fullName:"",email:"",phone:"",employeeId:"",department:"",designation:"",dateOfJoining:"",salary:"",password:"",confirmPassword:"" };
  const [data, setData] = useState(isEdit ? { ...editEmp, password:"", confirmPassword:"" } : blank);
  const [errors, setErrors] = useState({});
  const [showPw, setShowPw] = useState(false);
  const [showCpw, setShowCpw] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  const set = (k, v) => {
    setData(prev => ({ ...prev, [k]: v }));
    if (errors[k]) setErrors(prev => { const ne = { ...prev }; delete ne[k]; return ne; });
  };

  const inp = (field) => ({
    style: {
      width: "100%", padding: "8px 10px", borderRadius: 8, fontSize: 13,
      border: `1px solid ${errors[field] ? "#FCA5A5" : "#D1D5DB"}`,
      background: errors[field] ? "#FFF7F7" : "#fff", color: "#111827",
      outline: "none", boxSizing: "border-box",
    }
  });

  const handleSubmit = () => {
    const dupId = employees.find(e => e.employeeId === data.employeeId && (!isEdit || e.id !== editEmp.id));
    const dupEmail = employees.find(e => e.email === data.email && (!isEdit || e.id !== editEmp.id));
    const errs = validateForm(data, isEdit);
    if (dupId) errs.employeeId = "Employee ID already exists";
    if (dupEmail) errs.email = "Email already registered";
    if (Object.keys(errs).length) { setErrors(errs); return; }
    const { password, confirmPassword, ...empData } = data;
    onSave({ ...empData, salary: Number(empData.salary) }, isEdit);
  };

  return (
    <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, marginBottom: 16 }}>
      {/* Form header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: 9, background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
            {isEdit ? "✏️" : "👤"}
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "#111827" }}>{isEdit ? "Edit employee" : "Add new employee"}</p>
            <p style={{ margin: 0, fontSize: 12, color: "#6B7280" }}>{isEdit ? `Updating ${editEmp.fullName}` : "All fields are required"}</p>
          </div>
        </div>
        <button onClick={onCancel} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF", fontSize: 20 }}>✕</button>
      </div>

      {/* 2-column grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <FF label="Full name" error={errors.fullName} hint="Alphabets & spaces only">
          <input {...inp("fullName")} placeholder="e.g. Aarav Sharma" value={data.fullName} onChange={e => set("fullName", e.target.value)} />
        </FF>

        <FF label="Email address" error={errors.email} hint="Must end with @company.com">
          <input {...inp("email")} type="email" placeholder="user@company.com" value={data.email} onChange={e => set("email", e.target.value)} />
        </FF>

        <FF label="Phone number" error={errors.phone} hint="10 digits, starting with 6–9">
          <input {...inp("phone")} placeholder="9876543210" value={data.phone} maxLength={10} onChange={e => set("phone", e.target.value.replace(/\D/g, ""))} />
        </FF>

        <FF label="Employee ID" error={errors.employeeId} hint="Format: EMP-001">
          <input {...inp("employeeId")} placeholder="EMP-001" value={data.employeeId} onChange={e => set("employeeId", e.target.value.toUpperCase())} />
        </FF>

        <FF label="Department" error={errors.department}>
          <select
            value={data.department} onChange={e => set("department", e.target.value)}
            style={{ ...inp("department").style }}
          >
            <option value="">Select department…</option>
            {DEPTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </FF>

        <FF label="Designation" error={errors.designation} hint="Job title or role">
          <input {...inp("designation")} placeholder="e.g. React Developer" value={data.designation} onChange={e => set("designation", e.target.value)} />
        </FF>

        <FF label="Date of joining" error={errors.dateOfJoining}>
          <input {...inp("dateOfJoining")} type="date" max={today} value={data.dateOfJoining} onChange={e => set("dateOfJoining", e.target.value)} />
        </FF>

        <FF label="Salary (₹)" error={errors.salary} hint="₹10,000 – ₹2,00,000">
          <input {...inp("salary")} type="number" placeholder="25000" value={data.salary} onChange={e => set("salary", e.target.value)} />
        </FF>

        {!isEdit && (
          <>
            <FF label="Password" error={errors.password} hint="8+ chars, A-Z a-z 0-9 symbol">
              <div style={{ position: "relative" }}>
                <input {...inp("password")} type={showPw ? "text" : "password"} placeholder="••••••••" value={data.password} onChange={e => set("password", e.target.value)} style={{ ...inp("password").style, paddingRight: 36 }} />
                <button type="button" onClick={() => setShowPw(v => !v)} style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontSize: 14, color: "#9CA3AF" }}>
                  {showPw ? "🙈" : "👁"}
                </button>
              </div>
            </FF>

            <FF label="Confirm password" error={errors.confirmPassword}>
              <div style={{ position: "relative" }}>
                <input {...inp("confirmPassword")} type={showCpw ? "text" : "password"} placeholder="••••••••" value={data.confirmPassword} onChange={e => set("confirmPassword", e.target.value)} style={{ ...inp("confirmPassword").style, paddingRight: 36 }} />
                <button type="button" onClick={() => setShowCpw(v => !v)} style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontSize: 14, color: "#9CA3AF" }}>
                  {showCpw ? "🙈" : "👁"}
                </button>
              </div>
            </FF>
          </>
        )}
      </div>

      {/* Validation error count summary */}
      {Object.keys(errors).length > 0 && (
        <div style={{ marginTop: 14, padding: "10px 14px", background: "#FEF2F2", border: "1px solid #FCA5A5", borderRadius: 8, fontSize: 12, color: "#B91C1C" }}>
          ⚠ Please fix {Object.keys(errors).length} validation error{Object.keys(errors).length > 1 ? "s" : ""} before submitting.
        </div>
      )}

      <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
        <button onClick={onCancel} style={{ padding: "8px 18px", borderRadius: 8, border: "1px solid #D1D5DB", background: "#F9FAFB", color: "#374151", cursor: "pointer", fontSize: 13, fontWeight: 500 }}>
          Cancel
        </button>
        <button onClick={handleSubmit} style={{ padding: "8px 18px", borderRadius: 8, border: "none", background: "#1D4ED8", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 500 }}>
          {isEdit ? "💾 Save changes" : "✅ Add employee"}
        </button>
      </div>
    </div>
  );
}

// Main App — wires Redux store, async load, CRUD, toasts, pagination
export default function App() {
  const [state, dispatch] = useReducer(empReducer, initState);
  const [toasts, setToasts] = useState([]);
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editEmp, setEditEmp] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");

  // Async data fetch (equivalent to fetchEmployees thunk in App.tsx)
  useEffect(() => {
    dispatch({ type: "SET_LOADING", payload: true });
    const fetchEmployees = async () => {
      try {
        await new Promise(r => setTimeout(r, 900)); // simulate fetch("/employees.json")
        dispatch({ type: "SET_EMPLOYEES", payload: SEED });
        addToast("Data loaded successfully", "success");
      } catch {
        dispatch({ type: "SET_ERROR", payload: "Failed to load employees" });
        addToast("Something went wrong", "error");
      }
    };
    fetchEmployees();
  }, []);

  // Sonner toast equivalent
  function addToast(msg, type = "success") {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500);
  }

  // Filtered + paginated employees (bonus: search & dept filter)
  const filtered = state.employees.filter(emp => {
    const s = search.toLowerCase();
    const ms = !s || emp.fullName.toLowerCase().includes(s) || emp.email.toLowerCase().includes(s) || emp.employeeId.toLowerCase().includes(s);
    const md = deptFilter === "All" || emp.department === deptFilter;
    return ms && md;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  const handleSave = (empData, isEdit) => {
    if (isEdit) {
      dispatch({ type: "UPDATE_EMPLOYEE", payload: empData });
      addToast("Employee updated successfully", "success");
    } else {
      dispatch({ type: "ADD_EMPLOYEE", payload: { ...empData, id: Date.now() } });
      addToast("Employee added successfully", "success");
    }
    setShowForm(false);
    setEditEmp(null);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    dispatch({ type: "DELETE_EMPLOYEE", payload: deleteTarget.id });
    addToast("Employee deleted successfully", "success");
    setDeleteTarget(null);
    const newTotal = Math.ceil((filtered.length - 1) / PER_PAGE);
    if (safePage > newTotal && safePage > 1) setPage(p => p - 1);
  };

  const deptCounts = state.employees.reduce((acc, emp) => {
    acc[emp.department] = (acc[emp.department] || 0) + 1; return acc;
  }, {});

  const avgSalary = state.employees.length
    ? Math.round(state.employees.reduce((s, e) => s + e.salary, 0) / state.employees.length)
    : 0;

  const latestHire = state.employees.length
    ? state.employees.reduce((a, b) => new Date(a.dateOfJoining) > new Date(b.dateOfJoining) ? a : b)
    : null;

  const isFormOpen = showForm || !!editEmp;

  return (
    <div style={{ minHeight: "100vh", background: "#F1F5F9", fontFamily: "system-ui,-apple-system,sans-serif", color: "#111827" }}>

      {/* ── Header ── */}
      <div style={{ background: "#042C53", padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 38, height: 38, background: "#378ADD", borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>👥</div>
          <div>
            <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: "#fff", letterSpacing: -0.4 }}>Employee Management</h1>
            <p style={{ margin: 0, fontSize: 12, color: "#B5D4F4" }}>
              {state.loading ? "Loading…" : `${state.employees.length} employees · ${Object.keys(deptCounts).length} active departments`}
            </p>
          </div>
        </div>
        {!isFormOpen
          ? <button onClick={() => { setShowForm(true); setEditEmp(null); setDeleteTarget(null); }} style={{ background: "#378ADD", color: "#fff", border: "none", padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 500 }}>
              + Add employee
            </button>
          : <button onClick={() => { setShowForm(false); setEditEmp(null); }} style={{ background: "rgba(255,255,255,0.15)", color: "#fff", border: "1px solid rgba(255,255,255,0.3)", padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 500 }}>
              ← Back to list
            </button>
        }
      </div>

      <div style={{ padding: "16px 24px" }}>

        {/* ── Sonner toasts ── */}
        {toasts.length > 0 && (
          <div style={{ marginBottom: 12, display: "flex", flexDirection: "column", gap: 6 }}>
            {toasts.map(t => {
              const ts = { success:{bg:"#ECFDF5",tx:"#065F46",bd:"#6EE7B7"}, error:{bg:"#FEF2F2",tx:"#991B1B",bd:"#FCA5A5"}, info:{bg:"#EFF6FF",tx:"#1E40AF",bd:"#93C5FD"} }[t.type] || {bg:"#F9FAFB",tx:"#374151",bd:"#D1D5DB"};
              return (
                <div key={t.id} style={{ background: ts.bg, color: ts.tx, border: `1px solid ${ts.bd}`, borderRadius: 8, padding: "10px 14px", fontSize: 13, fontWeight: 500, display: "flex", alignItems: "center", gap: 8 }}>
                  <span>{t.type === "success" ? "✓" : t.type === "error" ? "✕" : "ℹ"}</span>
                  {t.msg}
                </div>
              );
            })}
          </div>
        )}

        {/* ── Add / Edit form ── */}
        {isFormOpen && (
          <EmployeeForm
            editEmp={editEmp}
            employees={state.employees}
            onSave={handleSave}
            onCancel={() => { setShowForm(false); setEditEmp(null); }}
          />
        )}

        {/* ── Stats cards ── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 16 }}>
          {[
            { label:"Total employees", value: state.employees.length, icon:"👤", accent:"#E6F1FB" },
            { label:"Active departments", value: Object.keys(deptCounts).length, icon:"🏢", accent:"#EEEDFE" },
            { label:"Average salary", value: avgSalary ? `₹${(avgSalary/1000).toFixed(1)}K` : "—", icon:"💰", accent:"#E1F5EE" },
            { label:"Latest hire", value: latestHire ? latestHire.fullName.split(" ")[0] : "—", icon:"🆕", accent:"#FAECE7" },
          ].map(({ label, value, icon, accent }) => (
            <div key={label} style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 10, padding: "14px 16px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 11, color: "#6B7280", textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 500 }}>{label}</span>
                <span style={{ width: 28, height: 28, borderRadius: 6, background: accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>{icon}</span>
              </div>
              <p style={{ margin: 0, fontSize: 24, fontWeight: 600, color: "#111827" }}>{state.loading ? "…" : value}</p>
            </div>
          ))}
        </div>

        {/* ── Search + department filter ── */}
        <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 10, padding: "12px 16px", marginBottom: 12, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 200, position: "relative", display: "flex", alignItems: "center" }}>
            <span style={{ position: "absolute", left: 10, color: "#9CA3AF", fontSize: 14 }}>🔍</span>
            <input
              placeholder="Search by name, email, or employee ID…"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              style={{ width: "100%", padding: "7px 10px 7px 30px", border: "1px solid #D1D5DB", borderRadius: 8, background: "#F9FAFB", color: "#111827", fontSize: 13, outline: "none", boxSizing: "border-box" }}
            />
          </div>
          <select
            value={deptFilter}
            onChange={e => { setDeptFilter(e.target.value); setPage(1); }}
            style={{ padding: "7px 12px", border: "1px solid #D1D5DB", borderRadius: 8, background: "#F9FAFB", color: "#111827", fontSize: 13, outline: "none", cursor: "pointer" }}
          >
            <option value="All">All departments</option>
            {DEPTS.map(d => <option key={d} value={d}>{d} ({deptCounts[d] || 0})</option>)}
          </select>
          <span style={{ fontSize: 12, color: "#6B7280", whiteSpace: "nowrap" }}>
            {filtered.length} result{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* ── Employee table ── */}
        <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 10, overflow: "hidden", marginBottom: 12 }}>
          {state.loading ? (
            <div style={{ padding: 48, textAlign: "center", color: "#6B7280" }}>
              <p style={{ margin: "0 0 8px", fontSize: 28 }}>⏳</p>
              <p style={{ margin: 0, fontSize: 14 }}>Loading employee data…</p>
            </div>
          ) : paginated.length === 0 ? (
            <div style={{ padding: 48, textAlign: "center", color: "#9CA3AF" }}>
              <p style={{ margin: "0 0 8px", fontSize: 32 }}>🗂</p>
              <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 600, color: "#374151" }}>No employees found</p>
              <p style={{ margin: 0, fontSize: 12 }}>{search || deptFilter !== "All" ? "Try adjusting your search or filter" : "Click 'Add employee' to get started"}</p>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    {["#","Emp ID","Full name","Email","Phone","Department","Designation","Joined","Salary","Actions"].map((h, i) => (
                      <th key={h} style={{ padding: "10px 12px", textAlign: i === 9 ? "center" : "left", fontSize: 11, fontWeight: 600, color: "#6B7280", letterSpacing: 0.4, textTransform: "uppercase", whiteSpace: "nowrap" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((emp, i) => {
                    const isDel = deleteTarget?.id === emp.id;
                    const initials = emp.fullName.split(" ").map(w => w[0]).slice(0, 2).join("");
                    const doj = new Date(emp.dateOfJoining).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" });
                    return (
                      <tr key={emp.id} style={{ borderBottom: "1px solid #F3F4F6", background: isDel ? "#FFF0F0" : i % 2 === 0 ? "#fff" : "#FAFAFA" }}>
                        <td style={{ padding: "12px 12px", color: "#9CA3AF", fontSize: 12 }}>{(safePage-1)*PER_PAGE + i + 1}</td>
                        <td style={{ padding: "12px 12px" }}>
                          <code style={{ background: "#F3F4F6", padding: "2px 6px", borderRadius: 4, fontSize: 11, color: "#374151", fontFamily: "monospace" }}>{emp.employeeId}</code>
                        </td>
                        <td style={{ padding: "12px 12px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{ width: 28, height: 28, borderRadius: "50%", flexShrink: 0, background: "#E6F1FB", color: "#1E40AF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 600 }}>{initials}</div>
                            <span style={{ fontWeight: 500, color: "#111827", whiteSpace: "nowrap" }}>{emp.fullName}</span>
                          </div>
                        </td>
                        <td style={{ padding: "12px 12px", color: "#6B7280", whiteSpace: "nowrap" }}>{emp.email}</td>
                        <td style={{ padding: "12px 12px", fontFamily: "monospace", fontSize: 12, color: "#374151", whiteSpace: "nowrap" }}>{emp.phone}</td>
                        <td style={{ padding: "12px 12px" }}><DeptBadge dept={emp.department} /></td>
                        <td style={{ padding: "12px 12px", color: "#374151", whiteSpace: "nowrap" }}>{emp.designation}</td>
                        <td style={{ padding: "12px 12px", color: "#6B7280", fontSize: 12, whiteSpace: "nowrap" }}>{doj}</td>
                        <td style={{ padding: "12px 12px", fontWeight: 600, color: "#111827", whiteSpace: "nowrap" }}>₹{Math.round(emp.salary/1000)}K</td>
                        <td style={{ padding: "12px 12px" }}>
                          {isDel ? (
                            <div style={{ display: "flex", gap: 4, justifyContent: "center", alignItems: "center" }}>
                              <button onClick={handleDelete} style={{ background: "#DC2626", color: "#fff", border: "none", padding: "4px 10px", borderRadius: 6, cursor: "pointer", fontSize: 11, fontWeight: 500 }}>Confirm</button>
                              <button onClick={() => setDeleteTarget(null)} style={{ background: "#F3F4F6", color: "#374151", border: "1px solid #D1D5DB", padding: "4px 10px", borderRadius: 6, cursor: "pointer", fontSize: 11 }}>Cancel</button>
                            </div>
                          ) : (
                            <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
                              <button
                                onClick={() => { setEditEmp(emp); setShowForm(false); setDeleteTarget(null); }}
                                title="Edit employee"
                                style={{ background: "#EFF6FF", color: "#1D4ED8", border: "none", width: 28, height: 28, borderRadius: 6, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}
                              >✏</button>
                              <button
                                onClick={() => { setDeleteTarget(emp); setShowForm(false); setEditEmp(null); }}
                                title="Delete employee"
                                style={{ background: "#FEF2F2", color: "#DC2626", border: "none", width: 28, height: 28, borderRadius: 6, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}
                              >🗑</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── Pagination component ── */}
        {!state.loading && filtered.length > 0 && (
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 10, padding: "10px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <span style={{ fontSize: 12, color: "#6B7280" }}>
              Showing {Math.min((safePage-1)*PER_PAGE+1, filtered.length)}–{Math.min(safePage*PER_PAGE, filtered.length)} of {filtered.length} employees
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {/* Previous button — disabled on page 1 */}
              <button
                onClick={() => setPage(p => p - 1)}
                disabled={safePage <= 1}
                style={{ padding: "6px 12px", borderRadius: 7, fontSize: 13, border: "1px solid #D1D5DB", background: safePage <= 1 ? "#F9FAFB" : "#fff", color: safePage <= 1 ? "#D1D5DB" : "#374151", cursor: safePage <= 1 ? "not-allowed" : "pointer" }}
              >← Previous</button>
              {/* Page number buttons */}
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setPage(p)} style={{ width: 32, height: 32, borderRadius: 7, fontSize: 13, border: "1px solid " + (p === safePage ? "#1D4ED8" : "#D1D5DB"), background: p === safePage ? "#1D4ED8" : "#fff", color: p === safePage ? "#fff" : "#374151", cursor: "pointer", fontWeight: p === safePage ? 600 : 400 }}>
                  {p}
                </button>
              ))}
              {/* Next button — disabled on last page */}
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={safePage >= totalPages}
                style={{ padding: "6px 12px", borderRadius: 7, fontSize: 13, border: "1px solid #D1D5DB", background: safePage >= totalPages ? "#F9FAFB" : "#fff", color: safePage >= totalPages ? "#D1D5DB" : "#374151", cursor: safePage >= totalPages ? "not-allowed" : "pointer" }}
              >Next →</button>
            </div>
            <span style={{ fontSize: 12, color: "#6B7280" }}>Page {safePage} of {totalPages}</span>
          </div>
        )}

      </div>
    </div>
  );
}