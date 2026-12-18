
import { useEffect, useReducer, useRef, useState } from "react";
import "./App.css";

import { AppLayout } from "./components/AppLayout";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { EmployeeModal } from "./components/EmployeeModal";
import { EmployeeProfilePage } from "./pages/EmployeeProfilePage";
import { LoginScreen } from "./components/LoginScreen";

import {
  ATTENDANCE_STORAGE_KEY,
  DEPARTMENTS,
  PER_PAGE,
  THEME_STORAGE_KEY,
} from "./constants/appConstants";
import { initializeDemoDataIfFresh } from "./services/demoInitialization";

import {
  buildAnalytics,
  buildEmployeeDashboard,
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
import { TasksPage } from "./pages/TasksPage";
import { MyTasksPage } from "./pages/MyTasksPage";
import { ReportsPage } from "./pages/ReportsPage";
import { SettingsPage } from "./pages/SettingsPage";

import {
  employeeReducer,
  initialEmployeeState,
} from "./reducers/employeeReducer";

import {
  loadEmployees,
  saveEmployees,
} from "./services/employeeStorage";

import {
  clearSession,
  getSavedSession,
  saveSession,
} from "./services/sessionStorage";

import {
  findAccountByIdentity,
  applyVerifiedAccountLinks,
  countRegisteredAccounts,
  loadEmployeeAccounts,
  reconcileOrphanAccount,
  syncEmployeeAccount,
} from "./services/employeeAccountStorage";
import { exportData, restoreData } from "./services/dataRecovery";
import {
  decideLeaveRequest,
  isLeaveRequestOwnedBy,
  loadEmployeeLeaveRequests,
  loadLeaveRequests,
  submitLeaveRequest,
} from "./services/leaveStorage";
import {
  createTask,
  deleteTask,
  editTask,
  employeeTaskMetrics,
  isTaskAssignedToEmployee,
  loadEmployeeTasks,
  loadTasks,
  replyToTaskQuery,
  submitTaskQuery,
  taskMetrics,
  updateTaskStatus,
} from "./services/taskStorage";

function loadStoredJson(key, fallback, isValid, label) {
  try {
    const value = localStorage.getItem(key);

    if (value === null) return { value: fallback, ready: true, error: "" };

    const parsed = JSON.parse(value);
    if (!isValid(parsed)) {
      return {
        value: fallback,
        ready: false,
        error: `Stored ${label} data is invalid and was not changed.`,
      };
    }
    return { value: parsed, ready: true, error: "" };
  } catch (error) {
    return {
      value: fallback,
      ready: false,
      error: error instanceof SyntaxError
        ? `Stored ${label} data is malformed and was not changed.`
        : `Could not read stored ${label} data.`,
    };
  }
}

function isRecordArray(value) {
  return Array.isArray(value)
    && value.every((record) => record && typeof record === "object" && !Array.isArray(record));
}

export default function App() {
  const [state, dispatch] = useReducer(
    employeeReducer,
    initialEmployeeState
  );

  const [session, setSession] = useState(getSavedSession);
  const [bootstrap, setBootstrap] = useState({ ready: false, status: "", message: "" });
  const [accountRecords, setAccountRecords] = useState([]);

  // Prevent saving employee data before the initial load has completed.
  const employeesLoadedRef = useRef(false);

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) || "light";
    } catch {
      return "light";
    }
  });

  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All");
  const [status, setStatus] = useState("All");

  const [sort, setSort] = useState({
    key: "dateOfJoining",
    direction: "desc",
  });

  const [page, setPage] = useState(1);
  const [activeView, setActiveView] = useState("dashboard");

  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [modalEmployee, setModalEmployee] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [recoveryAccount, setRecoveryAccount] = useState(null);

  const [leaveData, setLeaveData] = useState({ requests: [], error: "" });
  const allLeaveRequests = leaveData.requests;
  const [taskData, setTaskData] = useState({ tasks: [], error: "" });
  const taskRecords = taskData.tasks;

  const [attendanceData, setAttendanceData] = useState({ rows: [], ready: true, error: "" });
  const attendanceRows = attendanceData.rows;
  const storageError = [
    leaveData.error,
    taskData.error,
    attendanceData.error,
  ].filter(Boolean).join(" ");

  const [toast, setToast] = useState("");

  const canManage = session?.role === "Admin";

  const currentEmployee = findSessionEmployee(
    state.employees,
    session
  );

  const analytics = buildAnalytics(state.employees, DEPARTMENTS);

  const visibleAttendanceRows = attendanceRows;

  const leaveRequests = canManage
    ? allLeaveRequests
    : currentEmployee
      ? allLeaveRequests.filter((request) => isLeaveRequestOwnedBy(request, currentEmployee))
      : [];

  const visibleTasks = canManage
    ? taskRecords
    : taskRecords.filter((task) => isTaskAssignedToEmployee(task, session));
  const visibleTaskMetrics = canManage
    ? taskMetrics(taskRecords)
    : employeeTaskMetrics(taskRecords, session);

  const registeredAccountCount = countRegisteredAccounts(accountRecords);

  const pendingLeaveCount = allLeaveRequests.filter(
    (request) => request.status === "Pending"
  ).length;

  const reportRows = buildReportRows(
    state.employees,
    DEPARTMENTS
  );

  const employeeDashboard = buildEmployeeDashboard(
    currentEmployee,
    leaveRequests
  );

  const filteredEmployees = sortEmployees(
    filterEmployees(state.employees, search, department, status),
    sort
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredEmployees.length / PER_PAGE)
  );

  const safePage = Math.min(page, totalPages);

  const pageEmployees = filteredEmployees.slice(
    (safePage - 1) * PER_PAGE,
    safePage * PER_PAGE
  );

  // Apply the selected theme after demo initialization has inspected browser storage.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;

    if (!bootstrap.ready || bootstrap.status === "error") return;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Theme still applies for the current session.
    }
  }, [theme, bootstrap.ready, bootstrap.status]);

  // Initialize only a genuinely fresh browser, then load all modules from durable storage.
  useEffect(() => {
    async function initialize() {
      let result;
      try {
        result = await initializeDemoDataIfFresh();
      } catch (error) {
        result = {
          status: "error",
          message: error instanceof Error ? error.message : "Demo initialization failed.",
        };
      }
      employeesLoadedRef.current = false;
      try {
        const accounts = loadEmployeeAccounts();
        const employees = applyVerifiedAccountLinks(loadEmployees(), accounts);
        setAccountRecords(accounts);
        dispatch({ type: "loaded", payload: employees });
        employeesLoadedRef.current = true;
      } catch (error) {
        dispatch({
          type: "failed",
          payload: error instanceof Error ? error.message : "Could not load employee data.",
        });
      }

      const storedSession = getSavedSession();
      try {
        setLeaveData({
          requests: !storedSession
            ? []
            : storedSession.role === "Admin"
              ? loadLeaveRequests()
              : loadEmployeeLeaveRequests(storedSession),
          error: "",
        });
      } catch (error) {
        setLeaveData({
          requests: [],
          error: error instanceof Error ? error.message : "Could not load leave requests.",
        });
      }
      try {
        setTaskData({
          tasks: !storedSession
            ? []
            : storedSession.role === "Admin"
              ? loadTasks()
              : loadEmployeeTasks(storedSession),
          error: "",
        });
      } catch (error) {
        setTaskData({
          tasks: [],
          error: error instanceof Error ? error.message : "Could not load tasks.",
        });
      }
      const attendance = loadStoredJson(ATTENDANCE_STORAGE_KEY, [], isRecordArray, "attendance");
      setAttendanceData({
        rows: attendance.value,
        ready: attendance.ready,
        error: attendance.error,
      });
      setBootstrap({ ...result, ready: true });
    }

    initialize();
  }, []);

  // Save only after employee data has successfully loaded.
  // This prevents stale empty state from overwriting localStorage.
  useEffect(() => {
    if (
      !session ||
      state.loading ||
      !employeesLoadedRef.current
    ) {
      return;
    }

    try {
      saveEmployees(state.employees);
    } catch (error) {
      dispatch({
        type: "failed",
        payload: error instanceof Error ? error.message : "Could not save employee data.",
      });
    }
  }, [state.employees, state.loading, session]);

  function showToast(message) {
    setToast(message);

    window.setTimeout(() => {
      setToast("");
    }, 2600);
  }

  function handleLogin(user, registeredEmployees, registeredAccounts) {
    try {
      setLeaveData({
        requests: user.role === "Admin"
          ? loadLeaveRequests()
          : loadEmployeeLeaveRequests(user),
        error: "",
      });
    } catch (error) {
      setLeaveData({
        requests: [],
        error: error instanceof Error ? error.message : "Could not load leave requests.",
      });
    }
    try {
      setTaskData({
        tasks: user.role === "Admin" ? loadTasks() : loadEmployeeTasks(user),
        error: "",
      });
    } catch (error) {
      setTaskData({
        tasks: [],
        error: error instanceof Error ? error.message : "Could not load tasks.",
      });
    }
    saveSession(user);
    setSession(user);
    setActiveView("dashboard");
    if (registeredEmployees) {
      dispatch({ type: "loaded", payload: registeredEmployees });
    }
    if (registeredAccounts) setAccountRecords(registeredAccounts);
  }

  function handleLogout() {
    clearSession();

    setSession(null);
    setLeaveData({ requests: [], error: "" });
    setTaskData({ tasks: [], error: "" });
    setActiveView("dashboard");
  }

  function handleSort(key) {
    setSort((prev) => ({
      key,
      direction:
        prev.key === key && prev.direction === "asc"
          ? "desc"
          : "asc",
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

  function handleStatusChange(value) {
    setStatus(value);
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

  function openRecoveryModal(account) {
    setRecoveryAccount(account);
    setModalEmployee({
      ...createEmployeePlaceholder(),
      email: account.email,
      employeeId: account.employeeId || "",
    });
    setIsModalOpen(true);
  }

  function createEmployeePlaceholder() {
    return {
      id: Date.now(),
      fullName: "",
      email: "",
      phone: "",
      employeeId: "",
      department: "",
      designation: "",
      dateOfJoining: "",
      salary: "",
      photo: "",
      status: "Active",
      accountStatus: "not_registered",
      accountCreatedAt: null,
      accountId: "",
    };
  }

  function handleSaveEmployee(employee, isEdit) {
    if (recoveryAccount) {
      try {
        const reconciled = reconcileOrphanAccount(recoveryAccount, employee);
        const accounts = loadEmployeeAccounts();
        setAccountRecords(accounts);
        dispatch({ type: "added", payload: reconciled });
        setRecoveryAccount(null);
        setIsModalOpen(false);
        setModalEmployee(null);
        showToast("Orphaned account reconciled safely.");
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not reconcile account.");
      }
      return;
    }
    if (isEdit) {
      const previousEmployee = state.employees.find(
        (item) => item.id === employee.id
      );

      const updatedEmployee = {
        ...employee,
        accountStatus:
          employee.accountStatus ||
          previousEmployee?.accountStatus ||
          "not_registered",

        accountId:
          employee.accountId ||
          (previousEmployee?.accountStatus === "registered"
            ? previousEmployee.accountId
            : ""),

        accountCreatedAt:
          employee.accountCreatedAt ||
          previousEmployee?.accountCreatedAt ||
          null,
      };

      try {
        syncEmployeeAccount(previousEmployee, updatedEmployee);
        setAccountRecords(loadEmployeeAccounts());
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not update the linked account.");
        return;
      }

      dispatch({
        type: "updated",
        payload: updatedEmployee,
      });
    } else {
      const newProfile = applyVerifiedAccountLinks([{
        ...employee,
        accountStatus: "not_registered",
        accountCreatedAt: null,
        accountId: "",
      }], accountRecords)[0];
      dispatch({
        type: "added",
        payload: newProfile,
      });
    }

    setIsModalOpen(false);
    setModalEmployee(null);

    showToast(
      isEdit ? "Employee updated." : "Employee added."
    );
  }

  function handleDeleteEmployee() {
    if (!confirmDelete) return;

    dispatch({
      type: "deleted",
      payload: confirmDelete.id,
    });
    if (selectedEmployee?.id === confirmDelete.id) setSelectedEmployee(null);

    setConfirmDelete(null);

    showToast("Employee deleted.");
  }

  function handleExportCsv() {
    exportEmployeesToCsv(
      filteredEmployees,
      "employees.csv"
    );

    showToast("CSV export ready.");
  }

  function handleExportData() {
    try {
      exportData(state.employees, accountRecords);
      showToast("Private JSON backup ready.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not export data.");
    }
  }

  function handleRestoreData(payload) {
    try {
      const restored = restoreData(payload);
      setAccountRecords(restored.accounts);
      dispatch({ type: "loaded", payload: restored.employees });
      showToast("Validated data merged; existing records were preserved.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not restore data.");
    }
  }

  function handleLeaveStatusChange(requestId, status, rejectionReason = "") {
    try {
      const request = decideLeaveRequest(session, requestId, status, rejectionReason);
      setLeaveData((previous) => ({
        ...previous,
        requests: previous.requests.map((item) => item.id === request.id ? request : item),
      }));
      showToast(`Leave request ${status.toLowerCase()}.`);
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not save leave status.");
      return false;
    }
  }

  function handleLeaveSubmit(input) {
    try {
      const request = submitLeaveRequest(session, currentEmployee, input);
      setLeaveData((previous) => ({ ...previous, requests: [...previous.requests, request] }));
      showToast("Leave request submitted.");
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not submit leave request.");
      return false;
    }
  }

  function handleTaskCreate(fields, assignee) {
    try {
      const task = createTask(session, fields, assignee);
      setTaskData((previous) => ({ ...previous, tasks: [...previous.tasks, task] }));
      showToast("Task created.");
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not create task.");
      return false;
    }
  }

  function handleTaskEdit(taskId, fields, assignee) {
    try {
      const task = editTask(session, taskId, fields, assignee);
      setTaskData((previous) => ({
        ...previous,
        tasks: previous.tasks.map((item) => item.id === task.id ? task : item),
      }));
      showToast("Task updated.");
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not update task.");
      return false;
    }
  }

  function handleTaskDelete(taskId) {
    try {
      deleteTask(session, taskId);
      setTaskData((previous) => ({ ...previous, tasks: previous.tasks.filter((task) => task.id !== taskId) }));
      showToast("Task deleted.");
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not delete task.");
      return false;
    }
  }

  function handleTaskStatusChange(taskId, status) {
    try {
      const task = updateTaskStatus(session, taskId, status);
      setTaskData((previous) => ({
        ...previous,
        tasks: previous.tasks.map((item) => item.id === task.id ? task : item),
      }));
      showToast("Task status updated.");
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not update task status.");
      return false;
    }
  }

  function handleTaskQuery(taskId, question) {
    try {
      const query = submitTaskQuery(session, taskId, question);
      setTaskData((previous) => ({
        ...previous,
        tasks: previous.tasks.map((task) => task.id === taskId
          ? { ...task, discussions: [...task.discussions, query] }
          : task),
      }));
      showToast("Task query submitted.");
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not submit task query.");
      return false;
    }
  }

  function handleTaskReply(taskId, queryId, body) {
    try {
      const reply = replyToTaskQuery(session, taskId, queryId, body);
      setTaskData((previous) => ({
        ...previous,
        tasks: previous.tasks.map((task) => task.id === taskId
          ? {
              ...task,
              discussions: task.discussions.map((query) => query.id === queryId
                ? { ...query, replies: [...query.replies, reply] }
                : query),
            }
          : task),
      }));
      showToast("Reply sent.");
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not send reply.");
      return false;
    }
  }

  function handleAttendanceRowsChange(rows) {
    if (!attendanceData.ready) {
      showToast("Attendance could not be saved because stored data is invalid.");
      return;
    }
    try {
      localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(rows));
      setAttendanceData((previous) => ({ ...previous, rows }));
    } catch {
      showToast("Could not save attendance. Existing data was preserved.");
    }
  }

  function toggleTheme() {
    setTheme((prev) =>
      prev === "light" ? "dark" : "light"
    );
  }

  function renderActiveView() {
    if (
      !canManage &&
      ["employees", "reports", "settings", "tasks"].includes(activeView)
    ) {
      return (
        <EmployeeProfilePage employee={currentEmployee} />
      );
    }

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
          onStatusChange={handleStatusChange}
          onEdit={openEditModal}
          onExport={handleExportCsv}
          onPageChange={setPage}
          onSearchChange={handleSearchChange}
          onSelectEmployee={setSelectedEmployee}
          onSort={handleSort}
          page={safePage}
          search={search}
          selectedEmployee={
            selectedEmployee || pageEmployees[0]
          }
          sort={sort}
          status={status}
          totalPages={totalPages}
        />
      );
    }

    if (activeView === "attendance") {
      return (
        <AttendancePage
          currentEmployee={currentEmployee}
          rows={visibleAttendanceRows}
          canManage={canManage}
          onRowsChange={handleAttendanceRowsChange}
        />
      );
    }

    if (activeView === "leave") {
      return (
        <LeavePage
          canManage={canManage}
          currentEmployee={
            canManage ? null : currentEmployee
          }
          employees={state.employees}
          requests={leaveRequests}
          onStatusChange={handleLeaveStatusChange}
          onSubmit={handleLeaveSubmit}
        />
      );
    }

    if (activeView === "tasks" && canManage) {
      return (
        <TasksPage
          tasks={visibleTasks}
          employees={state.employees}
          metrics={visibleTaskMetrics}
          onCreate={handleTaskCreate}
          onEdit={handleTaskEdit}
          onDelete={handleTaskDelete}
          onReply={handleTaskReply}
        />
      );
    }

    if (activeView === "my-tasks" && !canManage) {
      return (
        <MyTasksPage
          tasks={visibleTasks}
          metrics={visibleTaskMetrics}
          onStatusChange={handleTaskStatusChange}
          onSubmitQuery={handleTaskQuery}
        />
      );
    }

    if (activeView === "profile") {
      return (
        <EmployeeProfilePage employee={currentEmployee} />
      );
    }

    if (activeView === "reports") {
      return (
        <ReportsPage
          analytics={analytics}
          canManage={canManage}
          reportRows={reportRows}
          onExport={handleExportCsv}
        />
      );
    }

    if (activeView === "settings") {
      return (
        <SettingsPage
          session={session}
          theme={theme}
          employees={state.employees}
          accounts={accountRecords}
          onCreateRecovery={openRecoveryModal}
          onExportData={handleExportData}
          onRestoreData={handleRestoreData}
          onThemeToggle={toggleTheme}
        />
      );
    }

    return (
      <DashboardPage
        analytics={analytics}
        canManage={canManage}
        employee={currentEmployee}
        employeeDashboard={employeeDashboard}
        leaveRequests={leaveRequests}
        attendanceRows={visibleAttendanceRows}
        registeredAccountCount={registeredAccountCount}
        unregisteredEmployeeCount={state.employees.filter(
          (employee) => employee.accountStatus !== "registered"
        ).length}
        pendingLeaveCount={pendingLeaveCount}
        taskMetrics={visibleTaskMetrics}
      />
    );
  }

  if (!bootstrap.ready) {
    return (
      <main className="login-shell">
        <section className="login-panel" role="status">Preparing this browser&apos;s workspace...</section>
      </main>
    );
  }

  if (!session) {
    return <LoginScreen onLogin={handleLogin} notice={bootstrap.status === "skipped-existing-data" || bootstrap.status === "error" ? bootstrap.message : ""} />;
  }

  if (
    !state.loading &&
    session.role === "Employee" &&
    !currentEmployee
  ) {
    clearSession();
    return <LoginScreen onLogin={handleLogin} />;
  }

  if (
    !state.loading &&
    session.role === "Employee"
  ) {
    let account;
    try {
      account = findAccountByIdentity(
        session.employeeId,
        session.email,
        session.accountId,
      );
    } catch {
      clearSession();
      return <LoginScreen onLogin={handleLogin} />;
    }

    if (
      !account ||
      !account.active ||
      account.accountId !== session.accountId ||
      String(account.email).toLowerCase() !== String(session.email).toLowerCase()
    ) {
      clearSession();
      return <LoginScreen onLogin={handleLogin} />;
    }
  }

  return (
    <AppLayout
      activeView={activeView}
      canManage={canManage}
      session={session}
      theme={theme}
      onAddEmployee={!state.loading && !state.error ? openCreateModal : null}
      onLogout={handleLogout}
      onThemeToggle={toggleTheme}
      onViewChange={setActiveView}
    >
      {toast && <div className="toast">{toast}</div>}

      <main className="content">
        {(bootstrap.status === "skipped-existing-data" || bootstrap.status === "error")
          && <div className="empty-state" role="status">{bootstrap.message}</div>}
        {state.error && (
          <div className="empty-state">{state.error}</div>
        )}
        {storageError && (
          <div className="empty-state" role="alert">{storageError}</div>
        )}

        {renderActiveView()}
      </main>

      {isModalOpen && (
        <EmployeeModal
          employee={modalEmployee}
          employees={state.employees}
          recoveryAccount={recoveryAccount}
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
