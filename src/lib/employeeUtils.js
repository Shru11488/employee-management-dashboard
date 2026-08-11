export function createEmployee() {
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
  };
}

export function validateEmployee(employee, employees, editingId = null) {
  const errors = {};
  const name = employee.fullName.trim();
  const email = employee.email.trim().toLowerCase();

  if (!name) errors.fullName = "Full name is required";
  else if (name.length < 3) errors.fullName = "Use at least 3 characters";
  else if (!/^[A-Za-z ]+$/.test(name)) errors.fullName = "Use letters and spaces only";

  if (!email) errors.email = "Email is required";
  else if (!/^[a-zA-Z0-9._%+-]+@company\.com$/.test(email)) errors.email = "Use a company email";

  if (!/^[6-9]\d{9}$/.test(employee.phone)) errors.phone = "Use a valid 10 digit phone";
  if (!/^EMP-\d{3}$/.test(employee.employeeId)) errors.employeeId = "Use format EMP-001";
  if (!employee.department) errors.department = "Choose a department";
  if (employee.designation.trim().length < 2) errors.designation = "Designation is required";

  if (!employee.dateOfJoining) errors.dateOfJoining = "Joining date is required";
  else if (new Date(employee.dateOfJoining) > new Date()) errors.dateOfJoining = "Date cannot be in the future";

  const salary = Number(employee.salary);
  if (!employee.salary && employee.salary !== 0) errors.salary = "Salary is required";
  else if (Number.isNaN(salary) || salary < 10000 || salary > 200000) errors.salary = "Use 10000 to 200000";

  const duplicateId = employees.some((item) => item.employeeId === employee.employeeId && item.id !== editingId);
  const duplicateEmail = employees.some((item) => item.email.toLowerCase() === email && item.id !== editingId);
  if (duplicateId) errors.employeeId = "Employee ID already exists";
  if (duplicateEmail) errors.email = "Email already exists";

  return errors;
}

export function filterEmployees(employees, search, department) {
  const term = search.trim().toLowerCase();
  return employees.filter((employee) => {
    const matchesDepartment = department === "All" || employee.department === department;
    const matchesSearch =
      !term ||
      employee.fullName.toLowerCase().includes(term) ||
      employee.email.toLowerCase().includes(term) ||
      employee.employeeId.toLowerCase().includes(term) ||
      employee.designation.toLowerCase().includes(term);
    return matchesDepartment && matchesSearch;
  });
}

export function sortEmployees(employees, sort) {
  return [...employees].sort((a, b) => {
    const left = a[sort.key];
    const right = b[sort.key];
    const normalizedLeft = sort.key === "salary" ? Number(left) : String(left).toLowerCase();
    const normalizedRight = sort.key === "salary" ? Number(right) : String(right).toLowerCase();
    if (normalizedLeft < normalizedRight) return sort.direction === "asc" ? -1 : 1;
    if (normalizedLeft > normalizedRight) return sort.direction === "asc" ? 1 : -1;
    return 0;
  });
}

export function buildAnalytics(employees, departments) {
  const salaries = employees.map((employee) => Number(employee.salary));
  const totalPayroll = salaries.reduce((sum, salary) => sum + salary, 0);
  const sortedByDate = [...employees].sort((a, b) => new Date(b.dateOfJoining) - new Date(a.dateOfJoining));
  const monthCounts = employees.reduce((acc, employee) => {
    const label = new Date(employee.dateOfJoining).toLocaleDateString("en-US", { month: "short", year: "2-digit" });
    acc[label] = (acc[label] || 0) + 1;
    return acc;
  }, {});

  return {
    totalEmployees: employees.length,
    activeDepartments: new Set(employees.map((employee) => employee.department)).size,
    totalPayroll,
    averageSalary: employees.length ? Math.round(totalPayroll / employees.length) : 0,
    minSalary: salaries.length ? Math.min(...salaries) : 0,
    maxSalary: salaries.length ? Math.max(...salaries) : 0,
    latestHire: sortedByDate[0],
    departmentRows: departments.map((department) => ({
      department,
      count: employees.filter((employee) => employee.department === department).length,
    })),
    growthRows: Object.entries(monthCounts).map(([label, count]) => ({ label, count })).slice(-6),
  };
}

export function buildAttendanceRows(employees) {
  const statuses = ["Present", "Present", "Present", "Remote", "Late", "Absent"];
  return employees.slice(0, 8).map((employee, index) => {
    const status = statuses[index % statuses.length];
    return {
      id: `${employee.id}-attendance`,
      employeeId: employee.employeeId,
      fullName: employee.fullName,
      department: employee.department,
      status,
      checkIn: status === "Absent" ? "-" : index % 3 === 0 ? "10:05 AM" : "09:3" + (index % 10) + " AM",
      checkOut: status === "Absent" ? "-" : "06:1" + (index % 10) + " PM",
    };
  });
}

export function buildLeaveRequests(employees) {
  const statuses = ["Pending", "Approved", "Rejected", "Pending"];
  const types = ["Casual Leave", "Sick Leave", "Earned Leave", "Work From Home"];
  return employees.slice(0, 6).map((employee, index) => ({
    id: `${employee.id}-leave`,
    employeeId: employee.employeeId,
    fullName: employee.fullName,
    department: employee.department,
    type: types[index % types.length],
    from: `2026-08-${String(12 + index).padStart(2, "0")}`,
    to: `2026-08-${String(13 + index).padStart(2, "0")}`,
    days: index % 3 === 0 ? 1 : 2,
    status: statuses[index % statuses.length],
  }));
}

export function buildReportRows(employees, departments) {
  return departments.map((department) => {
    const departmentEmployees = employees.filter((employee) => employee.department === department);
    const payroll = departmentEmployees.reduce((sum, employee) => sum + Number(employee.salary), 0);
    return {
      department,
      headcount: departmentEmployees.length,
      payroll,
      averageSalary: departmentEmployees.length ? Math.round(payroll / departmentEmployees.length) : 0,
    };
  });
}

export function findSessionEmployee(employees, session) {
  if (!session) return null;
  return (
    employees.find((employee) => employee.employeeId === session.employeeId) ||
    employees.find((employee) => employee.email.toLowerCase() === session.email.toLowerCase()) ||
    employees[0] ||
    null
  );
}

export function buildEmployeeDashboard(employee, leaveRequests = []) {
  if (!employee) {
    return {
      tasks: [],
      projects: [],
      leaves: { total: 0, used: 0, pending: 0, remaining: 0 },
      growth: [],
      performanceScore: 0,
      trainingHours: 0,
      nextReview: "-",
    };
  }

  const seed = Number(String(employee.id).replace(/\D/g, "")) || 1;
  const completedTasks = 8 + (seed % 6);
  const inProgressTasks = 2 + (seed % 4);
  const completedProjects = 1 + (seed % 3);
  const activeProjects = 1 + (seed % 2);
  const employeeLeaves = leaveRequests.filter((request) => request.employeeId === employee.employeeId);
  const usedLeaves = employeeLeaves
    .filter((request) => request.status === "Approved")
    .reduce((sum, request) => sum + request.days, 0);
  const pendingLeaves = employeeLeaves
    .filter((request) => request.status === "Pending")
    .reduce((sum, request) => sum + request.days, 0);
  const totalLeaves = 24;

  return {
    tasks: [
      { label: "Completed tasks", value: completedTasks, detail: "Closed this month" },
      { label: "In progress tasks", value: inProgressTasks, detail: "Currently assigned" },
      { label: "Blocked tasks", value: seed % 2, detail: "Needs support" },
    ],
    projects: [
      { name: `${employee.department} delivery sprint`, status: "In progress", progress: 62 + (seed % 25) },
      { name: "Quality improvement plan", status: "Completed", progress: 100 },
      { name: "Skill development track", status: activeProjects > 1 ? "In progress" : "Planned", progress: 35 + (seed % 30) },
    ],
    leaves: {
      total: totalLeaves,
      used: usedLeaves,
      pending: pendingLeaves,
      remaining: Math.max(totalLeaves - usedLeaves - pendingLeaves, 0),
    },
    completedProjects,
    activeProjects,
    performanceScore: 78 + (seed % 18),
    trainingHours: 12 + (seed % 14),
    nextReview: "15 Sep 2026",
    growth: [
      { label: "Q1", value: 58 + (seed % 8) },
      { label: "Q2", value: 66 + (seed % 10) },
      { label: "Q3", value: 74 + (seed % 12) },
      { label: "Now", value: 82 + (seed % 11) },
    ],
  };
}

export function getInitials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "NA";
}

export function formatMoney(value) {
  return `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
}

export function formatDate(value) {
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function employeesToCsv(employees) {
  const headers = ["Employee ID", "Full Name", "Email", "Phone", "Department", "Designation", "Date of Joining", "Salary"];
  const rows = employees.map((employee) => [
    employee.employeeId,
    employee.fullName,
    employee.email,
    employee.phone,
    employee.department,
    employee.designation,
    employee.dateOfJoining,
    employee.salary,
  ]);
  return [headers, ...rows].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
}

export function exportEmployeesToCsv(employees, filename) {
  const blob = new Blob([employeesToCsv(employees)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
