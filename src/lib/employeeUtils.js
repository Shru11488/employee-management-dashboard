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
    status: "Active",
    accountStatus: "not_registered",
    accountCreatedAt: null,
    accountId: "",
  };
}

export function validateEmployeePassword(password) {
  if (!password) return "All fields are required.";
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return "Password must include an uppercase letter, lowercase letter, and number.";
  }
  return "";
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

  const phone = String(employee.phone ?? "").trim();
  if (phone && !/^[6-9]\d{9}$/.test(phone)) errors.phone = "Use a valid 10 digit phone";
  if (!/^EMP-\d{3}$/.test(employee.employeeId)) errors.employeeId = "Use format EMP-001";
  if (!employee.department) errors.department = "Choose a department";
  if (employee.designation.trim().length < 2) errors.designation = "Designation is required";

  if (!employee.dateOfJoining) errors.dateOfJoining = "Joining date is required";
  else if (new Date(employee.dateOfJoining) > new Date()) errors.dateOfJoining = "Date cannot be in the future";

  const salaryValue = String(employee.salary ?? "").trim();
  if (salaryValue) {
    const salary = Number(salaryValue);
    if (!Number.isFinite(salary) || salary < 10000 || salary > 200000) {
      errors.salary = "Use 10000 to 200000";
    }
  }

  const duplicateId = employees.some((item) => item.employeeId === employee.employeeId && item.id !== editingId);
  const duplicateEmail = employees.some((item) => item.email.toLowerCase() === email && item.id !== editingId);
  if (duplicateId) errors.employeeId = "Employee ID already exists";
  if (duplicateEmail) errors.email = "Email already exists";

  return errors;
}

export function prepareEmployeeForSave(employee) {
  const salary = String(employee.salary ?? "").trim();
  return {
    ...employee,
    phone: String(employee.phone ?? "").trim(),
    salary: salary ? Number(salary) : "",
  };
}

export function filterEmployees(employees, search, department, status = "All") {
  const term = search.trim().toLowerCase();
  return employees.filter((employee) => {
    const matchesDepartment = department === "All" || employee.department === department;
    const matchesStatus = status === "All" || (employee.status || "Active") === status;
    const matchesSearch =
      !term ||
      String(employee.fullName || "").toLowerCase().includes(term) ||
      String(employee.email || "").toLowerCase().includes(term) ||
      String(employee.employeeId || "").toLowerCase().includes(term) ||
      String(employee.designation || "").toLowerCase().includes(term) ||
      String(employee.phone || "").toLowerCase().includes(term);
    return matchesDepartment && matchesStatus && matchesSearch;
  });
}

export function sortEmployees(employees, sort) {
  return [...employees].sort((a, b) => {
    const left = a[sort.key];
    const right = b[sort.key];
    if (sort.key === "salary") {
      const leftValue = getProvidedSalary(left);
      const rightValue = getProvidedSalary(right);
      const leftMissing = leftValue === null;
      const rightMissing = rightValue === null;
      if (leftMissing !== rightMissing) return leftMissing ? 1 : -1;
      if (leftMissing) return 0;
      const direction = sort.direction === "asc" ? 1 : -1;
      return (leftValue - rightValue) * direction;
    }
    const normalizedLeft = String(left).toLowerCase();
    const normalizedRight = String(right).toLowerCase();
    if (normalizedLeft < normalizedRight) return sort.direction === "asc" ? -1 : 1;
    if (normalizedLeft > normalizedRight) return sort.direction === "asc" ? 1 : -1;
    return 0;
  });
}

export function buildAnalytics(employees, departments) {
  const salaries = employees
    .map((employee) => getProvidedSalary(employee.salary))
    .filter((salary) => salary !== null);
  const totalPayroll = salaries.length
    ? salaries.reduce((sum, salary) => sum + salary, 0)
    : employees.length ? null : 0;
  const sortedByDate = [...employees].sort((a, b) => new Date(b.dateOfJoining) - new Date(a.dateOfJoining));
  const monthCounts = employees.reduce((acc, employee) => {
    const label = new Date(employee.dateOfJoining).toLocaleDateString("en-US", { month: "short", year: "2-digit" });
    acc[label] = (acc[label] || 0) + 1;
    return acc;
  }, {});

  return {
    totalEmployees: employees.length,
    activeEmployees: employees.filter((employee) => (employee.status || "Active") === "Active").length,
    activeDepartments: new Set(employees.map((employee) => employee.department)).size,
    totalPayroll,
    averageSalary: salaries.length
      ? Math.round(totalPayroll / salaries.length)
      : employees.length ? null : 0,
    minSalary: salaries.length ? Math.min(...salaries) : employees.length ? null : 0,
    maxSalary: salaries.length ? Math.max(...salaries) : employees.length ? null : 0,
    latestHire: sortedByDate[0],
    departmentRows: departments.map((department) => ({
      department,
      count: employees.filter((employee) => employee.department === department).length,
    })),
    growthRows: Object.entries(monthCounts).map(([label, count]) => ({ label, count })).slice(-6),
  };
}

export function buildReportRows(employees, departments) {
  return departments.map((department) => {
    const departmentEmployees = employees.filter((employee) => employee.department === department);
    const salaries = departmentEmployees
      .map((employee) => getProvidedSalary(employee.salary))
      .filter((salary) => salary !== null);
    const payroll = salaries.length
      ? salaries.reduce((sum, salary) => sum + salary, 0)
      : departmentEmployees.length ? null : 0;
    return {
      department,
      headcount: departmentEmployees.length,
      payroll,
      averageSalary: salaries.length
        ? Math.round(payroll / salaries.length)
        : departmentEmployees.length ? null : 0,
    };
  });
}

function getProvidedSalary(value) {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const salary = Number(value);
  return Number.isFinite(salary) ? salary : null;
}

export function applyLeaveStatuses(requests, statusById) {
  return requests.map((request) => ({
    ...request,
    status: statusById[request.id] || request.status,
  }));
}

export function findSessionEmployee(employees, session) {
  if (!session) return null;
  if (session.role === "Admin") return null;
  if (!session.employeeId || !session.accountId) return null;
  return employees.find((employee) =>
    employee.employeeId === session.employeeId
    && (employee.accountId || employee.employeeId) === session.accountId
    && employee.accountStatus === "registered",
  ) || null;
}

export function buildEmployeeDashboard(employee, leaveRequests = []) {
  if (!employee) {
    return {
      tasks: [],
      projects: [],
      leaves: { total: null, used: 0, pending: 0, remaining: null },
      growth: [],
      performanceScore: 0,
      trainingHours: 0,
      nextReview: "-",
    };
  }

  const employeeLeaves = leaveRequests.filter((request) => request.employeeId === employee.employeeId);
  const usedLeaves = employeeLeaves
    .filter((request) => request.status === "Approved")
    .reduce((sum, request) => sum + request.days, 0);
  const pendingLeaves = employeeLeaves
    .filter((request) => request.status === "Pending")
    .reduce((sum, request) => sum + request.days, 0);
  return {
    tasks: [],
    projects: [],
    leaves: {
      total: null,
      used: usedLeaves,
      pending: pendingLeaves,
      remaining: null,
    },
    completedProjects: 0,
    activeProjects: 0,
    performanceScore: null,
    trainingHours: null,
    nextReview: "Not scheduled",
    growth: [],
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
  if (value === null || value === undefined || String(value).trim() === "") return "Not provided";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "Not provided";
  return `Rs. ${amount.toLocaleString("en-IN")}`;
}

export function formatOptionalValue(value) {
  return value === null || value === undefined || String(value).trim() === ""
    ? "Not provided"
    : String(value);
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
  return [headers, ...rows].map((row) => row.map((cell) => {
    const value = cell === null || cell === undefined || String(cell).trim() === "" ? "" : String(cell);
    return `"${value.replaceAll('"', '""')}"`;
  }).join(",")).join("\n");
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
