import {
  ATTENDANCE_STORAGE_KEY,
  DATA_VERSION,
  DATA_VERSION_STORAGE_KEY,
  DEMO_INITIALIZATION_PENDING_KEY,
  DEMO_INITIALIZATION_STORAGE_KEY,
  EMPLOYEE_ACCOUNT_STORAGE_KEY,
  EMPLOYEE_STORAGE_KEY,
  LEAVE_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  TASK_STORAGE_KEY,
  THEME_STORAGE_KEY,
} from "../constants/appConstants.js";
import { validateEmployeePassword } from "../lib/employeeUtils.js";
import {
  applyVerifiedAccountLinks,
  createEmployeeAccount,
  loadEmployeeAccounts,
} from "./employeeAccountStorage.js";
import { saveEmployeesWithStorage, loadEmployeesWithStorage } from "./employeeStorage.js";
import { decideLeaveRequest, submitLeaveRequest } from "./leaveStorage.js";
import {
  createTask,
  replyToTaskQuery,
  submitTaskQuery,
  updateTaskStatus,
} from "./taskStorage.js";

export const DEMO_EMPLOYEE_CREDENTIALS = [
  { employeeId: "EMP-DEMO-101", email: "maya.chen@company.com", password: "PortalDemo2026" },
  { employeeId: "EMP-DEMO-102", email: "ethan.brooks@company.com", password: "TasksDemo2026" },
  { employeeId: "EMP-DEMO-103", email: "priya.nair@company.com", password: "ReportsDemo2026" },
];

const demoEmployees = [
  {
    id: 901,
    fullName: "Maya Chen",
    email: DEMO_EMPLOYEE_CREDENTIALS[0].email,
    phone: "555-0101",
    employeeId: DEMO_EMPLOYEE_CREDENTIALS[0].employeeId,
    department: "Frontend",
    designation: "Frontend Engineer",
    dateOfJoining: "2024-03-11",
    salary: 78000,
    status: "Active",
    accountStatus: "not_registered",
    accountId: "",
  },
  {
    id: 902,
    fullName: "Ethan Brooks",
    email: DEMO_EMPLOYEE_CREDENTIALS[1].email,
    phone: "555-0102",
    employeeId: DEMO_EMPLOYEE_CREDENTIALS[1].employeeId,
    department: "Backend",
    designation: "Backend Engineer",
    dateOfJoining: "2023-08-21",
    salary: 84000,
    status: "Active",
    accountStatus: "not_registered",
    accountId: "",
  },
  {
    id: 903,
    fullName: "Priya Nair",
    email: DEMO_EMPLOYEE_CREDENTIALS[2].email,
    phone: "555-0103",
    employeeId: DEMO_EMPLOYEE_CREDENTIALS[2].employeeId,
    department: "QA",
    designation: "Quality Analyst",
    dateOfJoining: "2024-01-15",
    salary: 72000,
    status: "Active",
    accountStatus: "not_registered",
    accountId: "",
  },
];

const seedStorageKeys = [
  EMPLOYEE_STORAGE_KEY,
  EMPLOYEE_ACCOUNT_STORAGE_KEY,
  ATTENDANCE_STORAGE_KEY,
  LEAVE_STORAGE_KEY,
  TASK_STORAGE_KEY,
  DATA_VERSION_STORAGE_KEY,
];
const allowedPreexistingKeys = new Set([
  SESSION_STORAGE_KEY,
  THEME_STORAGE_KEY,
  DEMO_INITIALIZATION_PENDING_KEY,
  ...seedStorageKeys,
]);

function getStorage(storageArg) {
  const storage = storageArg || (typeof localStorage === "undefined" ? null : localStorage);
  if (!storage) throw new Error("Browser storage is unavailable.");
  return storage;
}

function createMemoryStorage() {
  const values = new Map();
  return {
    get length() {
      return values.size;
    },
    getItem(key) {
      return values.has(String(key)) ? values.get(String(key)) : null;
    },
    setItem(key, value) {
      values.set(String(key), String(value));
    },
    removeItem(key) {
      values.delete(String(key));
    },
    key(index) {
      return [...values.keys()][index] || null;
    },
  };
}

function listStorageKeys(storage) {
  if (typeof storage.length === "number" && typeof storage.key === "function") {
    const keys = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key !== null) keys.push(key);
    }
    return keys;
  }
  return [
    ...seedStorageKeys,
    DEMO_INITIALIZATION_STORAGE_KEY,
    DEMO_INITIALIZATION_PENDING_KEY,
    SESSION_STORAGE_KEY,
    THEME_STORAGE_KEY,
  ].filter((key) => storage.getItem(key) !== null);
}

function dateOffset(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function employeeActor(employee) {
  return {
    role: "Employee",
    employeeId: employee.employeeId,
    email: employee.email,
    accountId: employee.accountId,
    name: employee.fullName,
  };
}

async function buildDemoPayload() {
  const memory = createMemoryStorage();
  const admin = { role: "Admin", name: "Demo Admin", email: "admin@company.com" };

  for (const credential of DEMO_EMPLOYEE_CREDENTIALS) {
    const error = validateEmployeePassword(credential.password);
    if (error) throw new Error(`The demo password configuration is invalid: ${error}`);
  }

  saveEmployeesWithStorage(demoEmployees, memory);
  const stagedEmployees = loadEmployeesWithStorage(memory);
  for (const credential of DEMO_EMPLOYEE_CREDENTIALS) {
    const result = await createEmployeeAccount(
      stagedEmployees,
      credential.email,
      credential.employeeId,
      credential.password,
      memory,
    );
    if (!result.account) {
      throw new Error(result.message || "Could not create a demo employee account.");
    }
  }

  const accounts = loadEmployeeAccounts(memory);
  const employees = applyVerifiedAccountLinks(stagedEmployees, accounts);
  saveEmployeesWithStorage(employees, memory);
  const profilesById = new Map(employees.map((employee) => [employee.employeeId, employee]));
  const attendance = employees.map((employee, index) => ({
    id: `demo-attendance-${employee.employeeId}`,
    date: new Date().toISOString().slice(0, 10),
    employeeId: employee.employeeId,
    fullName: employee.fullName,
    department: employee.department,
    status: ["Present", "Remote", "Late"][index],
    checkIn: ["09:02 AM", "09:15 AM", "09:27 AM"][index],
    checkOut: "-",
  }));
  memory.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(attendance));

  const maya = profilesById.get("EMP-DEMO-101");
  const ethan = profilesById.get("EMP-DEMO-102");
  const priya = profilesById.get("EMP-DEMO-103");
  const leaveRequests = [
    submitLeaveRequest(
      employeeActor(maya),
      maya,
      { type: "Casual", startDate: dateOffset(5), endDate: dateOffset(6), reason: "Personal appointment and travel." },
      memory,
    ),
    submitLeaveRequest(
      employeeActor(ethan),
      ethan,
      { type: "Paid", startDate: dateOffset(10), endDate: dateOffset(10), reason: "Planned personal day." },
      memory,
    ),
    submitLeaveRequest(
      employeeActor(priya),
      priya,
      { type: "Sick", startDate: dateOffset(15), endDate: dateOffset(16), reason: "Medical appointment." },
      memory,
    ),
  ];
  decideLeaveRequest(admin, leaveRequests[1].id, "Approved", "", memory);
  decideLeaveRequest(admin, leaveRequests[2].id, "Rejected", "Please select a date with available coverage.", memory);

  const taskSpecs = [
    {
      title: "Polish the employee directory",
      description: "Review the employee directory layout and resolve the remaining responsive spacing issues.",
      instructions: "Check desktop and tablet widths before marking this complete.",
      priority: "High",
      startDate: dateOffset(-2),
      dueDate: dateOffset(5),
      assignee: maya,
      status: "In Progress",
    },
    {
      title: "Review attendance summary",
      description: "Validate the weekly attendance summary and note any data gaps for the team.",
      instructions: "Share a short summary with the Admin.",
      priority: "Medium",
      startDate: dateOffset(-1),
      dueDate: dateOffset(7),
      assignee: ethan,
      status: "Blocked",
    },
    {
      title: "Verify leave workflow",
      description: "Walk through the leave request review states and verify the status details.",
      instructions: "Confirm the rejection reason is visible to the employee.",
      priority: "Urgent",
      startDate: dateOffset(-5),
      dueDate: dateOffset(-1),
      assignee: priya,
      status: "Completed",
    },
    {
      title: "Prepare monthly metrics",
      description: "Collect the available dashboard metrics for the monthly operations review.",
      instructions: "",
      priority: "Low",
      startDate: dateOffset(-6),
      dueDate: dateOffset(-1),
      assignee: maya,
      status: "To Do",
    },
  ];

  const tasks = [];
  for (const spec of taskSpecs) {
    const task = createTask(admin, spec, spec.assignee, memory);
    tasks.push(spec.status === "To Do"
      ? task
      : updateTaskStatus(
        employeeActor(spec.assignee),
        task.id,
        spec.status,
        memory,
      ));
  }
  const firstQuery = submitTaskQuery(
    employeeActor(maya),
    tasks[0].id,
    "Should the directory use the current compact card layout on tablet?",
    memory,
  );
  replyToTaskQuery(
    admin,
    tasks[0].id,
    firstQuery.id,
    "Yes, keep the compact layout and make sure names remain easy to scan.",
    memory,
  );
  submitTaskQuery(
    employeeActor(ethan),
    tasks[1].id,
    "I am waiting for the latest attendance export before I can finish the review.",
    memory,
  );

  return Object.fromEntries(seedStorageKeys.map((key) => [
    key,
    memory.getItem(key) ?? (key === ATTENDANCE_STORAGE_KEY || key === LEAVE_STORAGE_KEY || key === TASK_STORAGE_KEY
      ? "[]"
      : ""),
  ]));
}

function validatePendingJournal(raw) {
  let journal;
  try {
    journal = JSON.parse(raw);
  } catch {
    throw new Error("Demo initialization journal is malformed; stored data was left unchanged.");
  }
  if (!journal || journal.version !== 1 || !journal.values || typeof journal.values !== "object"
    || Array.isArray(journal.values)
    || Object.keys(journal.values).length !== seedStorageKeys.length
    || seedStorageKeys.some((key) => typeof journal.values[key] !== "string")) {
    throw new Error("Demo initialization journal is invalid; stored data was left unchanged.");
  }

  let employees;
  let accounts;
  let attendance;
  let leaves;
  let tasks;
  try {
    employees = JSON.parse(journal.values[EMPLOYEE_STORAGE_KEY]);
    accounts = JSON.parse(journal.values[EMPLOYEE_ACCOUNT_STORAGE_KEY]);
    attendance = JSON.parse(journal.values[ATTENDANCE_STORAGE_KEY]);
    leaves = JSON.parse(journal.values[LEAVE_STORAGE_KEY]);
    tasks = JSON.parse(journal.values[TASK_STORAGE_KEY]);
  } catch {
    throw new Error("Demo initialization journal contains malformed records; stored data was left unchanged.");
  }
  if (journal.values[DATA_VERSION_STORAGE_KEY] !== String(DATA_VERSION)
    || !Array.isArray(employees)
    || !Array.isArray(accounts)
    || !Array.isArray(attendance)
    || !Array.isArray(leaves)
    || !Array.isArray(tasks)
    || employees.length !== DEMO_EMPLOYEE_CREDENTIALS.length
    || accounts.length !== DEMO_EMPLOYEE_CREDENTIALS.length
    || accounts.some((account) => !account?.passwordHash || !account?.passwordSalt || account.password)
    || DEMO_EMPLOYEE_CREDENTIALS.some((credential) => {
      const employee = employees.find((item) => item.employeeId === credential.employeeId);
      const account = accounts.find((item) =>
        item.employeeId === credential.employeeId && item.email === credential.email,
      );
      return !employee || employee.email !== credential.email
        || employee.accountStatus !== "registered"
        || !account || employee.accountId !== account.accountId;
    })) {
    throw new Error("Demo initialization journal failed validation; stored data was left unchanged.");
  }
  return journal.values;
}

function commitJournal(storage, values) {
  for (const key of listStorageKeys(storage)) {
    if (key.startsWith("portfolio-") && !allowedPreexistingKeys.has(key)) {
      throw new Error("Browser data changed during demo initialization; no conflicting records were overwritten.");
    }
  }

  for (const key of seedStorageKeys) {
    const current = storage.getItem(key);
    if (current !== null && current !== values[key]) {
      throw new Error("Browser data changed during demo initialization; no employee records were overwritten.");
    }
    if (current === null) storage.setItem(key, values[key]);
    if (storage.getItem(key) !== values[key]) {
      throw new Error("Demo data could not be verified after writing; initialization can be resumed safely.");
    }
  }

  storage.setItem(DEMO_INITIALIZATION_STORAGE_KEY, "1");
  if (storage.getItem(DEMO_INITIALIZATION_STORAGE_KEY) !== "1") {
    throw new Error("Demo initialization could not be verified; its recovery journal was retained.");
  }
  storage.removeItem(DEMO_INITIALIZATION_PENDING_KEY);
}

export async function initializeDemoDataIfFresh(storageArg) {
  const storage = getStorage(storageArg);
  const initialized = storage.getItem(DEMO_INITIALIZATION_STORAGE_KEY);
  if (initialized === "1") return { status: "already-initialized", message: "" };
  if (initialized !== null) {
    throw new Error("Demo initialization marker is invalid; existing browser data was left unchanged.");
  }

  const pending = storage.getItem(DEMO_INITIALIZATION_PENDING_KEY);
  if (pending !== null) {
    const values = validatePendingJournal(pending);
    commitJournal(storage, values);
    return { status: "resumed", message: "Demo data initialization was safely resumed." };
  }

  const existingKeys = listStorageKeys(storage).filter((key) =>
    key.startsWith("portfolio-") && ![SESSION_STORAGE_KEY, THEME_STORAGE_KEY].includes(key),
  );
  if (existingKeys.length) {
    return {
      status: "skipped-existing-data",
      message: "Demo data was not added because browser storage already contains app records. Existing data was preserved.",
    };
  }

  const values = await buildDemoPayload();
  const markerAfterBuild = storage.getItem(DEMO_INITIALIZATION_STORAGE_KEY);
  if (markerAfterBuild === "1") return { status: "already-initialized", message: "" };
  if (markerAfterBuild !== null) {
    throw new Error("Demo initialization marker changed while preparing data; browser records were left unchanged.");
  }
  const pendingAfterBuild = storage.getItem(DEMO_INITIALIZATION_PENDING_KEY);
  if (pendingAfterBuild !== null) {
    const pendingValues = validatePendingJournal(pendingAfterBuild);
    commitJournal(storage, pendingValues);
    return { status: "resumed", message: "Demo data initialization was safely resumed." };
  }
  const changedKeys = listStorageKeys(storage).filter((key) =>
    key.startsWith("portfolio-") && ![SESSION_STORAGE_KEY, THEME_STORAGE_KEY].includes(key),
  );
  if (changedKeys.length) {
    return {
      status: "skipped-existing-data",
      message: "Demo data was not added because browser storage already contains app records. Existing data was preserved.",
    };
  }

  const journal = JSON.stringify({ version: 1, values });
  storage.setItem(DEMO_INITIALIZATION_PENDING_KEY, journal);
  if (storage.getItem(DEMO_INITIALIZATION_PENDING_KEY) !== journal) {
    throw new Error("Demo initialization journal could not be saved; no demo records were written.");
  }
  commitJournal(storage, values);
  return { status: "seeded", message: "A fictional demo workspace was initialized in this browser." };
}
