import test from "node:test";
import assert from "node:assert/strict";
import {
  ATTENDANCE_STORAGE_KEY,
  DEMO_INITIALIZATION_PENDING_KEY,
  DEMO_INITIALIZATION_STORAGE_KEY,
  EMPLOYEE_ACCOUNT_STORAGE_KEY,
  EMPLOYEE_STORAGE_KEY,
  LEAVE_STORAGE_KEY,
  TASK_STORAGE_KEY,
} from "../constants/appConstants.js";
import {
  DEMO_EMPLOYEE_CREDENTIALS,
  initializeDemoDataIfFresh,
} from "./demoInitialization.js";
import { findSessionEmployee } from "../lib/employeeUtils.js";
import { authenticateEmployee } from "./employeeAccountStorage.js";
import { taskMetrics } from "./taskStorage.js";

class MemoryStorage {
  values = new Map();

  get length() {
    return this.values.size;
  }

  getItem(key) {
    return this.values.has(key) ? this.values.get(key) : null;
  }

  setItem(key, value) {
    this.values.set(key, String(value));
  }

  removeItem(key) {
    this.values.delete(key);
  }

  key(index) {
    return [...this.values.keys()][index] || null;
  }
}

function readJson(storage, key) {
  return JSON.parse(storage.getItem(key));
}

test("a fresh browser receives linked fictional demo records and role-specific activity", async () => {
  const storage = new MemoryStorage();

  const result = await initializeDemoDataIfFresh(storage);
  const employees = readJson(storage, EMPLOYEE_STORAGE_KEY);
  const accounts = readJson(storage, EMPLOYEE_ACCOUNT_STORAGE_KEY);
  const attendance = readJson(storage, ATTENDANCE_STORAGE_KEY);
  const leave = readJson(storage, LEAVE_STORAGE_KEY);
  const tasks = readJson(storage, TASK_STORAGE_KEY);

  assert.equal(result.status, "seeded");
  assert.equal(storage.getItem(DEMO_INITIALIZATION_STORAGE_KEY), "1");
  assert.equal(storage.getItem(DEMO_INITIALIZATION_PENDING_KEY), null);
  assert.equal(employees.length, 3);
  assert.equal(accounts.length, DEMO_EMPLOYEE_CREDENTIALS.length);
  assert.equal(attendance.length, 3);
  assert.deepEqual(new Set(leave.map((request) => request.status)), new Set(["Pending", "Approved", "Rejected"]));
  assert.deepEqual(new Set(tasks.map((task) => task.status)), new Set(["To Do", "In Progress", "Blocked", "Completed"]));
  assert.equal(taskMetrics(tasks).overdue, 1);
  assert.equal(taskMetrics(tasks).unansweredQueries, 1);
  assert.ok(tasks.some((task) => task.discussions.some((query) => query.replies.length)));
  assert.ok(tasks.some((task) => task.discussions.some((query) => query.replies.length === 0)));

  for (const credential of DEMO_EMPLOYEE_CREDENTIALS) {
    const employee = employees.find((item) => item.employeeId === credential.employeeId);
    const account = accounts.find((item) => item.employeeId === credential.employeeId);
    assert.ok(employee);
    assert.equal(employee.email, credential.email);
    assert.equal(employee.accountStatus, "registered");
    assert.equal(employee.accountId, account.accountId);
    assert.ok(account.passwordHash);
    assert.ok(account.passwordSalt);
    assert.equal(Object.hasOwn(account, "password"), false);
    const authenticatedAccount = await authenticateEmployee(
      credential.email,
      credential.password,
      storage,
    );
    assert.equal(authenticatedAccount.accountId, account.accountId);
    assert.equal(findSessionEmployee(employees, {
      role: "Employee",
      email: credential.email,
      employeeId: credential.employeeId,
      accountId: account.accountId,
    }).fullName, employee.fullName);
  }
});

test("initialization runs once and preserves the exact saved demo data on refresh", async () => {
  const storage = new MemoryStorage();

  await initializeDemoDataIfFresh(storage);
  const before = [...storage.values.entries()];
  const result = await initializeDemoDataIfFresh(storage);

  assert.equal(result.status, "already-initialized");
  assert.deepEqual([...storage.values.entries()], before);
});

test("overlapping initialization attempts commit demo data only once", async () => {
  const storage = new MemoryStorage();

  const results = await Promise.all([
    initializeDemoDataIfFresh(storage),
    initializeDemoDataIfFresh(storage),
  ]);

  assert.deepEqual(results.map((result) => result.status).sort(), ["already-initialized", "seeded"]);
  assert.equal(readJson(storage, EMPLOYEE_STORAGE_KEY).length, 3);
  assert.equal(readJson(storage, EMPLOYEE_ACCOUNT_STORAGE_KEY).length, 3);
});

test("empty, partial, malformed, and populated app storage is never overwritten", async (t) => {
  const cases = [
    ["empty employee list", [[EMPLOYEE_STORAGE_KEY, "[]"]]],
    ["partial account data", [[EMPLOYEE_ACCOUNT_STORAGE_KEY, '[{"accountId":"keep"}]']]],
    ["malformed employee data", [[EMPLOYEE_STORAGE_KEY, "{not-json"]]],
    ["existing module records", [
      [EMPLOYEE_STORAGE_KEY, '[{"employeeId":"EMP-KEEP","email":"keep@company.com"}]'],
      [EMPLOYEE_ACCOUNT_STORAGE_KEY, '[{"accountId":"keep-account","passwordHash":"keep-hash","passwordSalt":"keep-salt"}]'],
      [ATTENDANCE_STORAGE_KEY, '[{"id":"keep-attendance"}]'],
      [LEAVE_STORAGE_KEY, '[{"id":"keep-leave"}]'],
      [TASK_STORAGE_KEY, '[{"id":"keep-task"}]'],
    ]],
  ];

  for (const [label, entries] of cases) {
    await t.test(label, async () => {
      const storage = new MemoryStorage();
      for (const [key, value] of entries) storage.setItem(key, value);
      const before = [...storage.values.entries()];

      const result = await initializeDemoDataIfFresh(storage);

      assert.equal(result.status, "skipped-existing-data");
      assert.deepEqual([...storage.values.entries()], before);
      assert.equal(storage.getItem(DEMO_INITIALIZATION_STORAGE_KEY), null);
    });
  }
});

test("a browser with only saved preferences can receive the first-time demo", async () => {
  const storage = new MemoryStorage();
  storage.setItem("portfolio-theme", "dark");

  const result = await initializeDemoDataIfFresh(storage);

  assert.equal(result.status, "seeded");
  assert.equal(storage.getItem("portfolio-theme"), "dark");
  assert.equal(readJson(storage, EMPLOYEE_STORAGE_KEY).length, 3);
});

test("an interrupted first-time write resumes from its journal without replacing records", async () => {
  class FailingStorage extends MemoryStorage {
    failAttendanceWrite = true;

    setItem(key, value) {
      if (key === ATTENDANCE_STORAGE_KEY && this.failAttendanceWrite) {
        this.failAttendanceWrite = false;
        throw new Error("Synthetic storage write failure");
      }
      super.setItem(key, value);
    }
  }
  const storage = new FailingStorage();

  await assert.rejects(initializeDemoDataIfFresh(storage), /Synthetic storage write failure/);
  assert.ok(storage.getItem(DEMO_INITIALIZATION_PENDING_KEY));
  const employeeData = storage.getItem(EMPLOYEE_STORAGE_KEY);
  assert.ok(employeeData);

  const result = await initializeDemoDataIfFresh(storage);

  assert.equal(result.status, "resumed");
  assert.equal(storage.getItem(EMPLOYEE_STORAGE_KEY), employeeData);
  assert.equal(storage.getItem(DEMO_INITIALIZATION_PENDING_KEY), null);
  assert.equal(readJson(storage, ATTENDANCE_STORAGE_KEY).length, 3);
});
