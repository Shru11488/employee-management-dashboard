import { useEffect, useReducer, useState } from "react";
import "./App.css";
import { AppLayout } from "./components/AppLayout";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { EmployeeModal } from "./components/EmployeeModal";
import { LoginScreen } from "./components/LoginScreen";
import { DEPARTMENTS, LEAVE_STATUS_STORAGE_KEY, LEAVE_STORAGE_KEY, PER_PAGE, THEME_STORAGE_KEY } from "./constants/appConstants";
import {
  buildAnalytics,
  buildAttendanceRows,
  buildEmployeeDashboard,
  buildLeaveRequests,
  buildReportRows,
  exportEmployeesToCsv,
  filterEmployees,
  findSessionEmployee,
  sortEmployees,
} from "./lib/employeeUtils";
import { AttendancePage } from "./pages/AttendancePage";
import { DashboardPage } from "./pages/DashboardPage";
import { EmployeesPage } from "./pages/EmployeesPage";
import { LeavePage } from "./pages/LeavePage";
import { ReportsPage } from "./pages/ReportsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { employeeReducer, initialEmployeeState } from "./reducers/employeeReducer";
import { loadEmployees, saveEmployees } from "./services/employeeStorage";
import { clearSession, getSavedSession, saveSession } from "./services/sessionStorage";

function loadJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [state, dispatch] = useReducer(employeeReducer, initialEmployeeState);
  const [session, setSession] = useState(getSavedSession);
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_STORAGE_KEY) || "light");
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All");
  const [sort, setSort] = useState({ key: "dateOfJoining", direction: "desc" });
  const [page, setPage] = useState(1);
  const [activeView, setActiveView] = useState("dashboard");
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [modalEmployee, setModalEmployee] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [submittedLeaveRequests, setSubmittedLeaveRequests] = useState(() => loadJson(LEAVE_STORAGE_KEY, []));
  const [leaveStatusById, setLeaveStatusById] = useState(() => loadJson(LEAVE_STATUS_STORAGE_KEY, {}));
  const [toast, setToast] = useState("");

  const canManage = session?.role === "Admin";
  const analytics = buildAnalytics(state.employees, DEPARTMENTS);
  const attendanceRows = buildAttendanceRows(state.employees);
  const leaveRequests = [...submittedLeaveRequests, ...buildLeaveRequests(state.employees)].map((request) => ({
    ...request,
    status: leaveStatusById[request.id] || request.status,
  }));
  const reportRows = buildReportRows(state.employees, DEPARTMENTS);
  const currentEmployee = findSessionEmployee(state.employees, session);
  const employeeDashboard = buildEmployeeDashboard(currentEmployee, leaveRequests);
  const filteredEmployees = sortEmployees(filterEmployees(state.employees, search, department), sort);
  const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageEmployees = filteredEmployees.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    if (!session) return;

    const timeout = window.setTimeout(() => {
      try {
        dispatch({ type: "loaded", payload: loadEmployees() });
      } catch {
        dispatch({ type: "failed", payload: "Could not load employee data." });
      }
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [session]);

  useEffect(() => {
    if (!state.loading && session) saveEmployees(state.employees);
  }, [state.employees, state.loading, session]);

  useEffect(() => {
    localStorage.setItem(LEAVE_STORAGE_KEY, JSON.stringify(submittedLeaveRequests));
  }, [submittedLeaveRequests]);

  useEffect(() => {
    localStorage.setItem(LEAVE_STATUS_STORAGE_KEY, JSON.stringify(leaveStatusById));
  }, [leaveStatusById]);

  function showToast(message) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }

  function handleLogin(user) {
    saveSession(user);
    setSession(user);
  }

  function handleLogout() {
    clearSession();
    setSession(null);
    dispatch({ type: "loaded", payload: [] });
  }

  function handleSort(key) {
    setSort((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  }

  function handleSearchChange(value) {
    setSearch(value);
    setPage(1);
  }

  function handleDepartmentChange(value) {
    setDepartment(value);
    setPage(1);
  }

  function openCreateModal() {
    setModalEmployee(null);
    setIsModalOpen(true);
  }

  function openEditModal(employee) {
    setModalEmployee(employee);
    setIsModalOpen(true);
  }

  function handleSaveEmployee(employee, isEdit) {
    dispatch({ type: isEdit ? "updated" : "added", payload: employee });
    setIsModalOpen(false);
    setModalEmployee(null);
    showToast(isEdit ? "Employee updated." : "Employee added.");
  }

  function handleDeleteEmployee() {
    dispatch({ type: "deleted", payload: confirmDelete.id });
    setConfirmDelete(null);
    showToast("Employee deleted.");
  }

  function handleExportCsv() {
    exportEmployeesToCsv(filteredEmployees, "employees.csv");
    showToast("CSV export ready.");
  }

  function handleSubmitLeaveRequest(request) {
    setSubmittedLeaveRequests((prev) => [request, ...prev]);
    showToast("Leave request sent to admin.");
  }

  function handleLeaveStatusChange(requestId, status) {
    setLeaveStatusById((prev) => ({ ...prev, [requestId]: status }));
    showToast(`Leave ${status.toLowerCase()} in mock UI.`);
  }

  function toggleTheme() {
    setTheme(theme === "light" ? "dark" : "light");
  }

  function renderActiveView() {
    if (activeView === "employees") {
      return (
        <EmployeesPage
          canManage={canManage}
          department={department}
          employees={pageEmployees}
          filteredCount={filteredEmployees.length}
          loading={state.loading}
          onDelete={setConfirmDelete}
          onDepartmentChange={handleDepartmentChange}
          onEdit={openEditModal}
          onExport={handleExportCsv}
          onPageChange={setPage}
          onSearchChange={handleSearchChange}
          onSelectEmployee={setSelectedEmployee}
          onSort={handleSort}
          page={safePage}
          search={search}
          selectedEmployee={selectedEmployee || pageEmployees[0]}
          sort={sort}
          totalPages={totalPages}
        />
      );
    }

    if (activeView === "attendance") return <AttendancePage currentEmployee={currentEmployee} rows={attendanceRows} />;
    if (activeView === "leave") {
      return (
        <LeavePage
          canManage={canManage}
          currentEmployee={canManage ? null : currentEmployee}
          requests={leaveRequests}
          onStatusChange={handleLeaveStatusChange}
          onSubmitRequest={handleSubmitLeaveRequest}
          onToast={showToast}
        />
      );
    }
    if (activeView === "reports") {
      return <ReportsPage analytics={analytics} canManage={canManage} reportRows={reportRows} onExport={handleExportCsv} />;
    }
    if (activeView === "settings") return <SettingsPage session={session} theme={theme} onThemeToggle={toggleTheme} />;
    return (
      <DashboardPage
        analytics={analytics}
        canManage={canManage}
        employee={currentEmployee}
        employeeDashboard={employeeDashboard}
      />
    );
  }

  if (!session) return <LoginScreen onLogin={handleLogin} />;

  return (
    <AppLayout
      activeView={activeView}
      canManage={canManage}
      session={session}
      theme={theme}
      onAddEmployee={openCreateModal}
      onLogout={handleLogout}
      onThemeToggle={toggleTheme}
      onViewChange={setActiveView}
    >

      {toast && <div className="toast">{toast}</div>}

      <main className="content">
        {state.error && <div className="empty-state">{state.error}</div>}
        {renderActiveView()}
      </main>

      {isModalOpen && (
        <EmployeeModal
          employee={modalEmployee}
          employees={state.employees}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveEmployee}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          employee={confirmDelete}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={handleDeleteEmployee}
        />
      )}
    </AppLayout>
  );
}
