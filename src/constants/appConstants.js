export const PER_PAGE = 5;

export const EMPLOYEE_STORAGE_KEY = "portfolio-employees";
export const LEAVE_STATUS_STORAGE_KEY = "portfolio-leave-statuses";
export const LEAVE_STORAGE_KEY = "portfolio-leave-requests";
export const SESSION_STORAGE_KEY = "portfolio-session";
export const THEME_STORAGE_KEY = "portfolio-theme";

export const DEPARTMENTS = ["Frontend", "Backend", "UI/UX", "QA", "HR", "Sales", "Marketing"];

export const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "employees", label: "Employees" },
  { id: "attendance", label: "Attendance" },
  { id: "leave", label: "Leave" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" },
];

export const LEAVE_TYPES = ["Casual Leave", "Sick Leave", "Earned Leave", "Work From Home"];

export const USERS = [
  { email: "admin@company.com", password: "Admin@123", role: "Admin", name: "Shruti Admin" },
  { email: "aarav@company.com", password: "Employee@123", role: "Employee", name: "Aarav Sharma", employeeId: "EMP-001" },
  { email: "viewer@company.com", password: "Viewer@123", role: "Employee", name: "Aarav Sharma", employeeId: "EMP-001" },
];
