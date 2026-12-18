import test from "node:test";
import assert from "node:assert/strict";
import {
  decideLeaveRequest,
  loadEmployeeLeaveRequests,
  isLeaveRequestOwnedBy,
  loadLeaveRequests,
  submitLeaveRequest,
  validateLeaveRequest,
} from "./leaveStorage.js";
import { LEAVE_BACKUP_STORAGE_KEY, LEAVE_STATUS_STORAGE_KEY, LEAVE_STORAGE_KEY } from "../constants/appConstants.js";

function createStorage(entries = []) {
  const values = new Map(entries);
  return {
    values,
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
  };
}

const employee = {
  id: 1,
  fullName: "Employee One",
  employeeId: "EMP-101",
  email: "one@company.com",
  accountId: "account-101",
  department: "QA",
};
const employeeActor = { ...employee, role: "Employee" };
const admin = { role: "Admin", name: "Admin", email: "admin@company.com" };
const validInput = {
  type: "Casual",
  startDate: "2026-12-22",
  endDate: "2026-12-23",
  reason: "Personal appointment",
};

test("validates all leave fields and rejects invalid or reversed dates", () => {
  assert.deepEqual(validateLeaveRequest({}), {
    type: "Select a leave type",
    startDate: "Select a start date",
    endDate: "Select an end date",
    reason: "Enter a reason",
  });
  assert.equal(validateLeaveRequest({ ...validInput, endDate: "2026-12-20" }).endDate, "End date cannot be before start date");
  assert.equal(validateLeaveRequest({ ...validInput, startDate: "2026-02-30" }).startDate, "Enter a valid start date");
});

test("submits leave for the signed-in employee and persists it", () => {
  const storage = createStorage();
  const request = submitLeaveRequest(employeeActor, employee, validInput, storage);
  assert.equal(request.status, "Pending");
  assert.equal(request.employeeId, employee.employeeId);
  assert.equal(request.employeeEmail, employee.email);
  assert.equal(request.days, 2);
  assert.equal(loadLeaveRequests(storage)[0].id, request.id);
  assert.deepEqual(JSON.parse(storage.getItem(LEAVE_STORAGE_KEY)), [request]);
});

test("rejects overlapping pending or approved leave but permits rejected date ranges", () => {
  const existing = {
    id: "leave-existing",
    employeeId: employee.employeeId,
    employeeEmail: employee.email,
    type: "Sick",
    startDate: "2026-12-23",
    endDate: "2026-12-24",
    status: "Pending",
  };
  const storage = createStorage([[LEAVE_STORAGE_KEY, JSON.stringify([existing])]]);
  assert.throws(() => submitLeaveRequest(employeeActor, employee, validInput, storage), /overlaps/);
  storage.setItem(LEAVE_STORAGE_KEY, JSON.stringify([{ ...existing, status: "Approved" }]));
  assert.throws(() => submitLeaveRequest(employeeActor, employee, validInput, storage), /overlaps/);
  storage.setItem(LEAVE_STORAGE_KEY, JSON.stringify([{ ...existing, status: "Rejected" }]));
  assert.equal(submitLeaveRequest(employeeActor, employee, validInput, storage).status, "Pending");
});

test("employees cannot submit or inspect another employee's leave", () => {
  const other = { ...employee, employeeId: "EMP-102", email: "two@company.com", accountId: "account-102" };
  const storage = createStorage();
  assert.throws(() => submitLeaveRequest(employeeActor, other, validInput, storage), /own employee profile/);
  const own = submitLeaveRequest(employeeActor, employee, validInput, storage);
  assert.equal(isLeaveRequestOwnedBy(own, employee), true);
  assert.equal(isLeaveRequestOwnedBy(own, other), false);
  const secondRequest = {
    ...own,
    id: "leave-for-other",
    employeeId: other.employeeId,
    employeeEmail: other.email,
    accountId: other.accountId,
  };
  storage.setItem(LEAVE_STORAGE_KEY, JSON.stringify([own, secondRequest]));
  assert.deepEqual(loadEmployeeLeaveRequests(employeeActor, storage).map((request) => request.id), [own.id]);
  assert.throws(() => loadEmployeeLeaveRequests({ ...employeeActor, role: "Admin" }, storage), /valid employee account/);
  assert.throws(() => submitLeaveRequest({ ...employeeActor, role: "Admin" }, employee, validInput, storage), /own employee profile/);
});

test("only Admin can approve or reject and rejection reasons persist", () => {
  const storage = createStorage();
  const request = submitLeaveRequest(employeeActor, employee, validInput, storage);
  assert.throws(() => decideLeaveRequest(employeeActor, request.id, "Approved", "", storage), /Only Admin/);
  const rejected = decideLeaveRequest(admin, request.id, "Rejected", "Coverage is unavailable.", storage);
  assert.equal(rejected.rejectionReason, "Coverage is unavailable.");
  assert.equal(loadLeaveRequests(storage)[0].status, "Rejected");
  assert.equal(loadLeaveRequests(storage)[0].rejectionReason, "Coverage is unavailable.");
  assert.throws(() => decideLeaveRequest(admin, request.id, "Approved", "", storage), /Only pending/);
});

test("Admin approval persists and becomes part of overlap validation", () => {
  const storage = createStorage();
  const request = submitLeaveRequest(employeeActor, employee, validInput, storage);
  const approved = decideLeaveRequest(admin, request.id, "Approved", "", storage);
  assert.equal(approved.status, "Approved");
  assert.equal(approved.rejectionReason, "");
  assert.equal(loadLeaveRequests(storage)[0].status, "Approved");
  assert.throws(() => submitLeaveRequest(employeeActor, employee, {
    ...validInput,
    startDate: "2026-12-23",
    endDate: "2026-12-24",
  }, storage), /overlaps/);
});

test("legacy statuses are read without rewriting and existing leave records are backed up before changes", () => {
  const legacy = [{
    id: "legacy-leave",
    employeeId: employee.employeeId,
    fullName: employee.fullName,
    type: "Paid",
    from: "2026-12-01",
    to: "2026-12-01",
    status: "Pending",
  }];
  const raw = JSON.stringify(legacy);
  const storage = createStorage([
    [LEAVE_STORAGE_KEY, raw],
    [LEAVE_STATUS_STORAGE_KEY, JSON.stringify({ "legacy-leave": "Approved" })],
  ]);
  assert.equal(loadLeaveRequests(storage)[0].status, "Approved");
  assert.equal(storage.getItem(LEAVE_STORAGE_KEY), raw);
  storage.setItem(LEAVE_STATUS_STORAGE_KEY, JSON.stringify({ "legacy-leave": "Pending" }));
  decideLeaveRequest(admin, "legacy-leave", "Rejected", "Reason", storage);
  assert.equal(storage.getItem(LEAVE_BACKUP_STORAGE_KEY), raw);
  assert.equal(loadLeaveRequests(storage)[0].status, "Rejected");
  assert.equal(loadLeaveRequests(storage)[0].rejectionReason, "Reason");
});

test("malformed leave storage is reported and left untouched", () => {
  const storage = createStorage([[LEAVE_STORAGE_KEY, "{bad json"]]);
  assert.throws(() => loadLeaveRequests(storage), /malformed JSON/);
  assert.throws(() => submitLeaveRequest(employeeActor, employee, validInput, storage), /malformed JSON/);
  assert.equal(storage.getItem(LEAVE_STORAGE_KEY), "{bad json");
});
