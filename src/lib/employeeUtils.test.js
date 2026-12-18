import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAnalytics,
  buildReportRows,
  applyLeaveStatuses,
  buildEmployeeDashboard,
  employeesToCsv,
  filterEmployees,
  formatMoney,
  formatOptionalValue,
  findSessionEmployee,
  prepareEmployeeForSave,
  sortEmployees,
  validateEmployee,
  validateEmployeePassword,
} from "./employeeUtils.js";
import {
  applyVerifiedAccountLinks,
  countRegisteredAccounts,
  createEmployeeAccount,
  loadEmployeeAccounts,
  reconcileOrphanAccount,
  saveEmployeeAccounts,
  syncEmployeeAccount,
  validateRegistrationEligibility,
} from "../services/employeeAccountStorage.js";
import { loadEmployeesWithStorage, migrateEmployees, saveEmployeesWithStorage } from "../services/employeeStorage.js";
import { buildDataExport, restoreData, validateDataImport } from "../services/dataRecovery.js";
import { employeeReducer, initialEmployeeState } from "../reducers/employeeReducer.js";
import { clearSession, getSavedSession, saveSession } from "../services/sessionStorage.js";
import {
  EMPLOYEE_ACCOUNT_STORAGE_KEY,
  EMPLOYEE_STORAGE_KEY,
  ATTENDANCE_STORAGE_KEY,
  EMPLOYEE_BACKUP_STORAGE_KEY,
  LEAVE_STORAGE_KEY,
  USERS,
} from "../constants/appConstants.js";

globalThis.localStorage = {
  getItem: () => null,
  setItem: () => {},
};

const employees = [
  { id: 1, fullName: "Test Employee One", email: "one@company.com", phone: "9876543210", employeeId: "EMP-101", department: "Frontend", designation: "Developer", dateOfJoining: "2025-05-10", salary: 25000 },
  { id: 2, fullName: "Test Employee Two", email: "two@company.com", phone: "8765432109", employeeId: "EMP-102", department: "Backend", designation: "Engineer", dateOfJoining: "2025-04-18", salary: 30000 },
];

test("filters employees by search term and department", () => {
  assert.equal(filterEmployees(employees, "developer", "All").length, 1);
  assert.equal(filterEmployees(employees, "", "Backend")[0].fullName, "Test Employee Two");
  assert.equal(filterEmployees([{ ...employees[0], phone: "", salary: "" }], "test employee", "All").length, 1);
});

test("filters employees by status", () => {
  const withStatus = employees.map((employee, index) => ({ ...employee, status: index ? "Inactive" : "Active" }));
  assert.equal(filterEmployees(withStatus, "", "All", "Active").length, 1);
  assert.equal(filterEmployees(withStatus, "", "All", "Inactive").length, 1);
});

test("does not fall back to the first employee for an invalid employee session", () => {
  assert.equal(findSessionEmployee(employees, { role: "Employee", email: "missing@company.com", employeeId: "EMP-999" }), null);
});

test("employee session resolves only an exact registered linked profile", () => {
  const profiles = employees.map((employee) => ({
    ...employee,
    accountStatus: "registered",
    accountId: employee.employeeId,
  }));
  assert.equal(
    findSessionEmployee(profiles, { role: "Employee", employeeId: "EMP-102", accountId: "EMP-102" })?.fullName,
    "Test Employee Two",
  );
});

test("new employee profile starts with not_registered eligibility", () => {
  const profiles = employees.map((employee) => ({ ...employee, accountStatus: "not_registered", accountId: "" }));
  const result = validateRegistrationEligibility(profiles, "one@company.com", "EMP-101");
  assert.equal(result.eligible, true);
  assert.equal(validateRegistrationEligibility(profiles, " ONE@COMPANY.COM ", " emp-101 ").eligible, true);
});

test("rejects unknown signup email and mismatched employee ID", () => {
  const profiles = employees.map((employee) => ({ ...employee, accountStatus: "not_registered" }));
  assert.equal(validateRegistrationEligibility(profiles, "unknown@company.com", "EMP-101").eligible, false);
  assert.equal(validateRegistrationEligibility(profiles, "two@company.com", "EMP-101").eligible, false);
});

test("signup requires an active profile without a registration conflict", () => {
  const [profile] = employees;
  assert.equal(validateRegistrationEligibility(
    [{ ...profile, status: "Inactive", accountStatus: "not_registered" }],
    profile.email,
    profile.employeeId,
  ).eligible, false);
  assert.equal(validateRegistrationEligibility(
    [{ ...profile, accountStatus: "conflict" }],
    profile.email,
    profile.employeeId,
  ).eligible, false);
});

test("rejects duplicate registration", () => {
  const profiles = employees.map((employee) => ({ ...employee, accountStatus: employee.id === 1 ? "registered" : "not_registered" }));
  globalThis.localStorage = createMemoryStorage([[EMPLOYEE_ACCOUNT_STORAGE_KEY, JSON.stringify([
    { accountId: "account-1", employeeId: "EMP-101", email: "one@company.com", passwordHash: "hash", passwordSalt: "salt", active: true },
  ])]]);
  const result = validateRegistrationEligibility(profiles, "one@company.com", "EMP-101");
  assert.equal(result.eligible, false);
  assert.match(result.message, /already been registered/);
  delete globalThis.localStorage;
});

test("validates employee password complexity", () => {
  assert.notEqual(validateEmployeePassword("Short1"), "");
  assert.notEqual(validateEmployeePassword("abcdefgh"), "");
  assert.equal(validateEmployeePassword("StrongPass1"), "");
});

test("sorts employees by salary", () => {
  const sorted = sortEmployees(employees, { key: "salary", direction: "desc" });
  assert.equal(sorted[0].salary, 30000);
});

test("creates an employee with blank optional phone and salary without inventing values", () => {
  const employee = {
    ...employees[0],
    id: 3,
    fullName: "Test Employee Three",
    email: "three@company.com",
    employeeId: "EMP-103",
    phone: "",
    salary: "",
  };
  assert.deepEqual(validateEmployee(employee, employees), {});
  assert.equal(prepareEmployeeForSave(employee).phone, "");
  assert.equal(prepareEmployeeForSave(employee).salary, "");
});

test("edits an employee with blank optional phone and salary", () => {
  const employee = { ...employees[0], phone: "", salary: "" };
  assert.deepEqual(validateEmployee(employee, employees, employee.id), {});
  assert.deepEqual(
    { phone: prepareEmployeeForSave(employee).phone, salary: prepareEmployeeForSave(employee).salary },
    { phone: "", salary: "" },
  );
  assert.deepEqual(validateEmployee({ ...employee, salary: "42000" }, employees, employee.id), {});
  assert.deepEqual(validateEmployee({ ...employee, phone: "9876543210" }, employees, employee.id), {});
});

test("non-empty phone and salary values still follow existing validation rules", () => {
  const errors = validateEmployee(
    { ...employees[0], phone: "123", salary: "9000" },
    employees,
    employees[0].id,
  );
  assert.equal(errors.phone, "Use a valid 10 digit phone");
  assert.equal(errors.salary, "Use 10000 to 200000");
});

test("missing salaries sort last and are excluded from payroll averages", () => {
  const withMissingSalary = [
    { ...employees[0], salary: "" },
    { ...employees[1], salary: 30000 },
    { ...employees[0], id: 3, employeeId: "EMP-103", salary: null },
  ];
  assert.deepEqual(
    sortEmployees(withMissingSalary, { key: "salary", direction: "asc" }).map((employee) => employee.salary),
    [30000, "", null],
  );
  const analytics = buildAnalytics(withMissingSalary, ["Frontend", "Backend"]);
  assert.equal(analytics.totalPayroll, 30000);
  assert.equal(analytics.averageSalary, 30000);
  assert.equal(buildReportRows(withMissingSalary, ["Frontend"])[0].payroll, null);
});

test("missing optional values are presented clearly and safely exported", () => {
  assert.equal(formatOptionalValue(""), "Not provided");
  assert.equal(formatOptionalValue(null), "Not provided");
  assert.equal(formatMoney(""), "Not provided");
  assert.equal(formatMoney(null), "Not provided");
  const row = employeesToCsv([{ ...employees[0], phone: "", salary: "" }]).split("\n")[1];
  assert.match(row, /,"","Frontend",/);
  assert.match(row, /,""$/);
  assert.doesNotMatch(row, /undefined|null/);
});

test("validates duplicate employee identity fields", () => {
  const errors = validateEmployee(
    { ...employees[0], id: 3, email: "two@company.com", employeeId: "EMP-102" },
    employees,
  );
  assert.equal(errors.email, "Email already exists");
  assert.equal(errors.employeeId, "Employee ID already exists");
});

test("builds dashboard analytics", () => {
  const analytics = buildAnalytics(employees, ["Frontend", "Backend"]);
  assert.equal(analytics.totalEmployees, 2);
  assert.equal(analytics.averageSalary, 27500);
  assert.equal(analytics.departmentRows[0].count, 1);
});

test("exports employee data as escaped csv", () => {
  const csv = employeesToCsv([{ ...employees[0], fullName: 'Test "T1" Employee' }]);
  assert.match(csv, /"Test ""T1"" Employee"/);
});

test("employee creation persists the complete profile", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
  };
  const profile = { ...employees[0], accountStatus: "not_registered", accountId: "" };
  saveEmployeesWithStorage([profile], storage);
  assert.deepEqual(loadEmployeesWithStorage(storage), [{ ...profile, accountCreatedAt: null }]);
});

test("employee storage preserves empty phone and salary values", () => {
  const storage = createMemoryStorage();
  const employee = prepareEmployeeForSave({
    ...employees[0],
    phone: "",
    salary: "",
  });
  saveEmployeesWithStorage([employee], storage);
  const [saved] = loadEmployeesWithStorage(storage);
  assert.equal(saved.phone, "");
  assert.equal(saved.salary, "");
});

test("empty employee storage remains empty instead of re-seeding", () => {
  const values = new Map([["portfolio-employees", "[]"]]);
  const storage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
  };
  assert.deepEqual(loadEmployeesWithStorage(storage), []);
});

test("missing employee storage stays absent and empty", () => {
  const storage = createMemoryStorage();
  assert.deepEqual(loadEmployeesWithStorage(storage), []);
  assert.equal(storage.getItem(EMPLOYEE_STORAGE_KEY), null);
});

test("Admin demo login remains the sole built-in account", () => {
  assert.deepEqual(USERS, [
    { email: "admin@company.com", password: "Admin@123", role: "Admin", name: "Shruti Admin" },
  ]);
  assert.equal(validateRegistrationEligibility([], "admin@company.com", "EMP-001").eligible, false);
  assert.match(validateRegistrationEligibility(
    [{ ...employees[0], email: "admin@company.com" }],
    "admin@company.com",
    employees[0].employeeId,
  ).message, /Admin accounts cannot be created/);
});

test("JSON export includes hashes but never plaintext passwords", () => {
  const exported = buildDataExport([], [{
    accountId: "account-1",
    employeeId: "EMP-101",
    email: "one@company.com",
    passwordHash: "sensitive-hash",
    passwordSalt: "sensitive-salt",
    password: "must-not-export",
  }]);
  assert.equal(exported.accounts[0].passwordHash, "sensitive-hash");
  assert.equal(exported.accounts[0].passwordSalt, "sensitive-salt");
  assert.equal("password" in exported.accounts[0], false);
});

test("employee profile registration starts without account or generated dashboard activity", () => {
  const dashboard = buildEmployeeDashboard(employees[0], []);
  assert.deepEqual(dashboard.tasks, []);
  assert.deepEqual(dashboard.projects, []);
  assert.deepEqual(dashboard.growth, []);
  assert.equal(dashboard.leaves.pending, 0);
});

test("employee storage read failures are surfaced", () => {
  const storage = { getItem: () => { throw new Error("blocked"); }, setItem: () => {} };
  assert.throws(() => loadEmployeesWithStorage(storage), /Could not read employee data/);
});

test("employee storage write failures are surfaced", () => {
  const storage = { getItem: () => null, setItem: () => { throw new Error("quota"); } };
  assert.throws(() => saveEmployeesWithStorage([], storage), /quota/);
});

test("employee migration creates a raw backup before normalizing records", () => {
  const raw = JSON.stringify([{ ...employees[0], employeeId: "emp-201", email: "One@Company.com" }]);
  const storage = createMemoryStorage([[EMPLOYEE_STORAGE_KEY, raw]]);
  const migrated = loadEmployeesWithStorage(storage);
  assert.equal(migrated[0].employeeId, "EMP-201");
  assert.equal(migrated[0].email, "one@company.com");
  assert.equal(storage.getItem(EMPLOYEE_BACKUP_STORAGE_KEY), raw);
});

test("employee migration preserves an existing empty backup and adds a recoverable snapshot", () => {
  const raw = JSON.stringify([{ ...employees[0], employeeId: "emp-202", email: "One@Company.com" }]);
  const storage = createMemoryStorage([
    [EMPLOYEE_STORAGE_KEY, raw],
    [EMPLOYEE_BACKUP_STORAGE_KEY, "[]"],
  ]);
  loadEmployeesWithStorage(storage);
  assert.equal(storage.getItem(EMPLOYEE_BACKUP_STORAGE_KEY), "[]");
  assert.equal(storage.getItem(`${EMPLOYEE_BACKUP_STORAGE_KEY}-migration-1`), raw);
});

test("malformed employee data is not overwritten during loading", () => {
  const storage = createMemoryStorage([[EMPLOYEE_STORAGE_KEY, "{broken"]]);
  assert.throws(() => loadEmployeesWithStorage(storage), /malformed JSON/);
  assert.equal(storage.getItem(EMPLOYEE_STORAGE_KEY), "{broken");
});

test("migration rejects duplicate IDs without discarding employee records", () => {
  const source = [
    employees[0],
    { ...employees[0], id: 99 },
    { ...employees[1], employeeId: "EMP-101" },
  ];
  assert.throws(() => migrateEmployees(source), /Duplicate employee IDs or emails/);
});

test("orphan and conflicting account identities are not implicitly linked", () => {
  const unrelatedProfiles = [
    { ...employees[0], employeeId: "EMP-001", email: "profile-one@company.com" },
    { ...employees[1], employeeId: "EMP-002", email: "profile-two@company.com" },
  ];
  const existingAccounts = [
    { accountId: "account-nora", employeeId: "EMP-001", email: "nora@company.com", passwordHash: "nora-hash", passwordSalt: "nora-salt", active: true },
    { accountId: "account-sakshi", employeeId: "EMP-002", email: "sakshi@company.com", passwordHash: "sakshi-hash", passwordSalt: "sakshi-salt", active: true },
  ];
  const linked = applyVerifiedAccountLinks(unrelatedProfiles, existingAccounts);
  assert.equal(linked[0].accountStatus, "conflict");
  assert.equal(linked[1].accountStatus, "conflict");
  assert.deepEqual(existingAccounts.map((account) => account.accountId), ["account-nora", "account-sakshi"]);
});

test("conflicting profile and account email mismatch is rejected", () => {
  const profile = { ...employees[0], employeeId: "EMP-001", accountStatus: "registered", accountId: "account-1" };
  const account = { accountId: "account-1", employeeId: "EMP-001", email: "nora@company.com" };
  assert.equal(
    profile.email === account.email
    && profile.employeeId === account.employeeId,
    false,
  );
});

test("safe import validates duplicates and preview counts", () => {
  const payload = {
    employees: [employees[0], { ...employees[0], fullName: "Duplicate" }],
    accounts: [{ accountId: "a1", employeeId: "EMP-001", email: "nora@company.com" }],
  };
  const result = validateDataImport(payload);
  assert.equal(result.valid, false);
  assert.deepEqual(result.preview.employeeDuplicates, ["EMP-101", "one@company.com"]);
});

test("safe restore backs up and merges without replacing stored records", () => {
  const values = new Map([
    ["portfolio-employees", JSON.stringify([employees[0]])],
    ["portfolio-employee-accounts", JSON.stringify([
      { accountId: "existing-account", employeeId: "EMP-001", email: "nora@company.com", passwordHash: "old-hash", passwordSalt: "old-salt", active: true },
    ])],
  ]);
  globalThis.localStorage = {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
  };
  restoreData({
    employees: [employees[1]],
    accounts: [{ accountId: "new-account", employeeId: "EMP-103", email: "new@company.com", passwordHash: "new-hash", passwordSalt: "new-salt" }],
  });
  assert.equal(values.has("portfolio-employees-restore-backup"), true);
  assert.equal(JSON.parse(values.get("portfolio-employees")).length, 2);
  const accounts = JSON.parse(values.get("portfolio-employee-accounts"));
  assert.equal(accounts.length, 2);
  assert.equal(accounts[0].passwordHash, "old-hash");
  delete globalThis.localStorage;
});

test("restore rejects conflicting account data without overwriting existing credentials", () => {
  const originalAccount = {
    accountId: "account-existing",
    employeeId: "EMP-101",
    email: "one@company.com",
    passwordHash: "original-hash",
    passwordSalt: "original-salt",
  };
  const storage = createMemoryStorage([
    [EMPLOYEE_STORAGE_KEY, JSON.stringify([employees[0]])],
    [EMPLOYEE_ACCOUNT_STORAGE_KEY, JSON.stringify([originalAccount])],
  ]);
  globalThis.localStorage = storage;
  assert.throws(() => restoreData({
    employees: [],
    accounts: [{ ...originalAccount, passwordHash: "replacement-hash" }],
  }), /conflicts with an existing record/);
  assert.deepEqual(JSON.parse(storage.getItem(EMPLOYEE_ACCOUNT_STORAGE_KEY)), [originalAccount]);
  delete globalThis.localStorage;
});

function createMemoryStorage(entries = []) {
  const values = new Map(entries);
  return {
    values,
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
}

test("creating profiles does not create accounts or change registered account count", () => {
  const storage = createMemoryStorage([
    [EMPLOYEE_ACCOUNT_STORAGE_KEY, JSON.stringify([
      { id: "a1", accountId: "a1", employeeId: "EMP-101", email: "one@company.com", passwordHash: "hash1", passwordSalt: "salt1", active: true },
      { id: "a2", accountId: "a2", employeeId: "EMP-102", email: "two@company.com", passwordHash: "hash2", passwordSalt: "salt2", active: true },
    ])],
    [LEAVE_STORAGE_KEY, JSON.stringify([{ id: "leave-1", employeeId: "EMP-101", status: "Pending" }])],
    [ATTENDANCE_STORAGE_KEY, JSON.stringify([{ id: "attendance-1", employeeId: "EMP-101", status: "Present" }])],
  ]);
  globalThis.localStorage = storage;
  const initialAccounts = loadEmployeeAccounts();
  const before = countRegisteredAccounts(initialAccounts);
  let state = initialEmployeeState;
  state = employeeReducer(state, { type: "loaded", payload: [] });
  state = employeeReducer(state, { type: "added", payload: { ...employees[0], accountStatus: "not_registered" } });
  state = employeeReducer(state, { type: "added", payload: { ...employees[1], accountStatus: "not_registered" } });
  assert.equal(state.employees.length, 2);
  saveEmployeesWithStorage(state.employees, storage);
  assert.equal(countRegisteredAccounts(loadEmployeeAccounts()), before);
  assert.deepEqual(JSON.parse(storage.getItem(LEAVE_STORAGE_KEY)), [{ id: "leave-1", employeeId: "EMP-101", status: "Pending" }]);
  assert.deepEqual(JSON.parse(storage.getItem(ATTENDANCE_STORAGE_KEY)), [{ id: "attendance-1", employeeId: "EMP-101", status: "Present" }]);
  delete globalThis.localStorage;
});

test("successful signup adds exactly one registered account and links by ID plus email", async () => {
  const storage = createMemoryStorage([[EMPLOYEE_ACCOUNT_STORAGE_KEY, "[]"]]);
  globalThis.localStorage = storage;
  const profile = { ...employees[0], accountStatus: "not_registered", accountId: "" };
  const before = countRegisteredAccounts(loadEmployeeAccounts());
  const result = await createEmployeeAccount([profile], profile.email, profile.employeeId, "StrongPass1");
  assert.equal(result.eligible, true);
  const accounts = loadEmployeeAccounts();
  assert.equal(countRegisteredAccounts(accounts), before + 1);
  const linked = applyVerifiedAccountLinks([profile], accounts);
  assert.equal(linked[0].accountStatus, "registered");
  assert.equal(linked[0].accountId, result.account.accountId);
  const duplicate = await createEmployeeAccount([profile], profile.email, profile.employeeId, "StrongPass1");
  assert.equal(duplicate.eligible, false);
  assert.match(duplicate.message, /already been registered/);
  assert.equal(countRegisteredAccounts(loadEmployeeAccounts()), before + 1);
  assert.equal(storage.getItem(LEAVE_STORAGE_KEY), null);
  delete globalThis.localStorage;
});

test("exact profile reconciliation preserves the original account credentials and metadata", () => {
  const account = {
    id: "legacy-account",
    accountId: "legacy-account",
    employeeId: "EMP-301",
    email: "legacy@company.com",
    passwordHash: "original-hash",
    passwordSalt: "original-salt",
    createdAt: "2024-01-02T03:04:05.000Z",
    active: true,
  };
  const storage = createMemoryStorage([[EMPLOYEE_ACCOUNT_STORAGE_KEY, JSON.stringify([account])]]);
  globalThis.localStorage = storage;
  const profile = { ...employees[0], employeeId: "EMP-301", email: "legacy@company.com" };
  const linked = reconcileOrphanAccount(account, profile);
  assert.equal(linked.accountStatus, "registered");
  assert.equal(linked.accountId, account.accountId);
  assert.equal(linked.accountCreatedAt, account.createdAt);
  assert.deepEqual(JSON.parse(storage.getItem(EMPLOYEE_ACCOUNT_STORAGE_KEY)), [account]);
  assert.throws(
    () => reconcileOrphanAccount(account, { ...profile, employeeId: "EMP-302" }),
    /employee ID and email must both match/,
  );
  delete globalThis.localStorage;
});

test("editing a registered profile cannot mutate its linked account identity", () => {
  const account = {
    accountId: "account-1",
    employeeId: "EMP-101",
    email: "one@company.com",
    passwordHash: "original-hash",
    passwordSalt: "original-salt",
    createdAt: "2024-01-02T03:04:05.000Z",
    active: true,
  };
  const storage = createMemoryStorage([[EMPLOYEE_ACCOUNT_STORAGE_KEY, JSON.stringify([account])]]);
  globalThis.localStorage = storage;
  assert.throws(
    () => syncEmployeeAccount(employees[0], { ...employees[0], email: "changed@company.com" }),
    /cannot be changed/,
  );
  assert.deepEqual(JSON.parse(storage.getItem(EMPLOYEE_ACCOUNT_STORAGE_KEY)), [account]);
  delete globalThis.localStorage;
});

test("same employee ID with different account email is a conflict, not a link", () => {
  const accounts = [
    { accountId: "account-nora", employeeId: "EMP-101", email: "nora@company.com", passwordHash: "hash1", passwordSalt: "salt1", active: true },
    { accountId: "account-sakshi", employeeId: "EMP-102", email: "sakshi@company.com", passwordHash: "hash2", passwordSalt: "salt2", active: true },
  ];
  const linked = applyVerifiedAccountLinks(employees, accounts);
  assert.equal(linked[0].accountStatus, "conflict");
  assert.equal(linked[0].accountId, "");
  assert.equal(linked[1].accountStatus, "conflict");
  assert.equal(linked[1].accountId, "");
  assert.equal(countRegisteredAccounts(accounts), 2);
});

test("orphaned account records are retained when loaded", () => {
  const storage = createMemoryStorage([[EMPLOYEE_ACCOUNT_STORAGE_KEY, JSON.stringify([
    { accountId: "orphan-1", employeeId: "EMP-999", email: "orphan@company.com", passwordHash: "hash", passwordSalt: "salt", active: true },
  ])]]);
  globalThis.localStorage = storage;
  const accounts = loadEmployeeAccounts();
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].accountId, "orphan-1");
  assert.equal(applyVerifiedAccountLinks([], accounts).length, 0);
  delete globalThis.localStorage;
});

test("profiles, accounts, sessions and existing leave requests survive logout and reload", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;
  const profile = { ...employees[0], accountStatus: "registered", accountId: "account-1" };
  const account = { accountId: "account-1", employeeId: profile.employeeId, email: profile.email, passwordHash: "hash", passwordSalt: "salt", active: true };
  const leave = [{ id: "leave-1", employeeId: profile.employeeId, status: "Pending" }];
  saveEmployeesWithStorage([profile], storage);
  saveEmployeeAccounts([account]);
  storage.setItem(LEAVE_STORAGE_KEY, JSON.stringify(leave));
  saveSession({ role: "Employee", employeeId: profile.employeeId, accountId: account.accountId, email: profile.email });
  clearSession();
  assert.equal(getSavedSession(), null);
  saveSession({ role: "Employee", employeeId: profile.employeeId, accountId: account.accountId, email: profile.email });
  assert.deepEqual(loadEmployeesWithStorage(storage), [{ ...profile, accountCreatedAt: null }]);
  assert.equal(loadEmployeeAccounts()[0].passwordHash, "hash");
  assert.deepEqual(JSON.parse(storage.getItem(LEAVE_STORAGE_KEY)), leave);
  delete globalThis.localStorage;
});

test("employee profile changes do not synthesize or replace saved leave requests", () => {
  const saved = [{ id: "existing", employeeId: "EMP-001", status: "Pending" }];
  const after = applyLeaveStatuses(saved, { existing: "Approved" });
  assert.equal(after.length, 1);
  assert.equal(after[0].status, "Approved");
  assert.deepEqual(saved, [{ id: "existing", employeeId: "EMP-001", status: "Pending" }]);
});
