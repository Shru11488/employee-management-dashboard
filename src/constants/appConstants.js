export const PER_PAGE = 5;

export const EMPLOYEE_STORAGE_KEY = "portfolio-employees";
export const LEAVE_STATUS_STORAGE_KEY = "portfolio-leave-statuses";
export const LEAVE_STORAGE_KEY = "portfolio-leave-requests";
export const LEAVE_BACKUP_STORAGE_KEY = "portfolio-leave-requests-backup";
export const ATTENDANCE_STORAGE_KEY = "portfolio-attendance";
export const TASK_STORAGE_KEY = "portfolio-tasks";
export const TASK_BACKUP_STORAGE_KEY = "portfolio-tasks-backup";
export const DEMO_INITIALIZATION_STORAGE_KEY = "portfolio-demo-initialized";
export const DEMO_INITIALIZATION_PENDING_KEY = "portfolio-demo-seed-pending";
export const SESSION_STORAGE_KEY = "portfolio-session";
export const THEME_STORAGE_KEY = "portfolio-theme";
export const EMPLOYEE_ACCOUNT_STORAGE_KEY = "portfolio-employee-accounts";
export const DATA_VERSION_STORAGE_KEY = "portfolio-data-version";
export const DATA_VERSION = 2;
export const EMPLOYEE_BACKUP_STORAGE_KEY = "portfolio-employees-backup";
export const EMPLOYEE_ACCOUNT_BACKUP_STORAGE_KEY = "portfolio-employee-accounts-backup";

export const DEPARTMENTS = ["Frontend", "Backend", "UI/UX", "QA", "HR", "Sales", "Marketing"];

export const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "employees", label: "Employees" },
  { id: "attendance", label: "Attendance" },
  { id: "leave", label: "Leave" },
  { id: "tasks", label: "Tasks" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" },
];

export const EMPLOYEE_NAV_ITEMS = [
  { id: "dashboard", label: "My Dashboard" },
  { id: "attendance", label: "My Attendance" },
  { id: "leave", label: "Leave Requests" },
  { id: "my-tasks", label: "My Tasks" },
  { id: "profile", label: "My Profile" },
];

export const LEAVE_TYPES = ["Casual", "Sick", "Paid", "Unpaid"];

export const USERS = [
  { email: "admin@company.com", password: "Admin@123", role: "Admin", name: "Shruti Admin" },
];
