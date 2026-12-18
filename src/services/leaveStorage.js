import {
  LEAVE_BACKUP_STORAGE_KEY,
  LEAVE_STATUS_STORAGE_KEY,
  LEAVE_STORAGE_KEY,
  LEAVE_TYPES,
} from "../constants/appConstants.js";

export const LEAVE_STATUSES = ["Pending", "Approved", "Rejected"];

function getStorage(storage) {
  const target = storage || (typeof localStorage === "undefined" ? null : localStorage);
  if (!target) throw new Error("Browser storage is unavailable.");
  return target;
}

function normalizeEmployeeId(value) {
  return String(value || "").trim().toUpperCase();
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function parseRequests(storage) {
  let raw;
  try {
    raw = storage.getItem(LEAVE_STORAGE_KEY);
  } catch {
    throw new Error("Could not read leave request data.");
  }
  if (raw === null) return { raw, requests: [] };

  let requests;
  try {
    requests = JSON.parse(raw);
  } catch {
    throw new Error("Leave request storage contains malformed JSON; existing data was preserved.");
  }
  if (!Array.isArray(requests) || requests.some((request) =>
    !request || typeof request !== "object" || Array.isArray(request)
    || request.id === undefined || !String(request.employeeId || "").trim(),
  )) {
    throw new Error("Leave request storage contains invalid records; existing data was preserved.");
  }
  return { raw, requests };
}

function parseStatuses(storage) {
  let raw;
  try {
    raw = storage.getItem(LEAVE_STATUS_STORAGE_KEY);
  } catch {
    throw new Error("Could not read leave status data.");
  }
  if (raw === null) return {};
  let statuses;
  try {
    statuses = JSON.parse(raw);
  } catch {
    throw new Error("Leave status storage contains malformed JSON; existing data was preserved.");
  }
  if (!statuses || typeof statuses !== "object" || Array.isArray(statuses)
    || Object.values(statuses).some((status) => !LEAVE_STATUSES.includes(status))) {
    throw new Error("Leave status storage contains invalid data; existing data was preserved.");
  }
  return statuses;
}

export function loadLeaveRequests(storageArg) {
  const storage = getStorage(storageArg);
  const { requests } = parseRequests(storage);
  const statuses = parseStatuses(storage);
  return requests.map((request) => ({
    ...request,
    status: request.leaveSchema === 1
      ? request.status || "Pending"
      : statuses[request.id] || request.status || "Pending",
    startDate: request.startDate || request.from || "",
    endDate: request.endDate || request.to || "",
    rejectionReason: request.rejectionReason || "",
  }));
}

export function loadEmployeeLeaveRequests(actor, storageArg) {
  if (actor?.role !== "Employee"
    || !normalizeEmployeeId(actor.employeeId)
    || !normalizeEmail(actor.email)
    || !String(actor.accountId || "")) {
    throw new Error("A valid employee account is required to load personal leave requests.");
  }
  const identity = {
    employeeId: actor.employeeId,
    email: actor.email,
    accountId: actor.accountId,
  };
  return loadLeaveRequests(storageArg).filter((request) => isLeaveRequestOwnedBy(request, identity));
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateLeaveRequest(input) {
  const errors = {};
  if (!String(input?.type || "").trim()) errors.type = "Select a leave type";
  else if (!LEAVE_TYPES.includes(input.type)) errors.type = "Select a valid leave type";
  if (!String(input?.startDate || "").trim()) errors.startDate = "Select a start date";
  else if (!isValidDate(input.startDate)) errors.startDate = "Enter a valid start date";
  if (!String(input?.endDate || "").trim()) errors.endDate = "Select an end date";
  else if (!isValidDate(input.endDate)) errors.endDate = "Enter a valid end date";
  else if (isValidDate(input.startDate) && input.endDate < input.startDate) {
    errors.endDate = "End date cannot be before start date";
  }
  if (!String(input?.reason || "").trim()) errors.reason = "Enter a reason";
  else if (String(input.reason).trim().length > 2000) errors.reason = "Reason must be 2000 characters or fewer";
  return errors;
}

function assertEmployeeIdentity(actor, employee) {
  if (actor?.role !== "Employee"
    || !employee
    || normalizeEmployeeId(actor.employeeId) !== normalizeEmployeeId(employee.employeeId)
    || normalizeEmail(actor.email) !== normalizeEmail(employee.email)
    || String(actor.accountId || "") !== String(employee.accountId || "")) {
    throw new Error("You can only manage leave requests for your own employee profile.");
  }
}

export function isLeaveRequestOwnedBy(request, employee) {
  return Boolean(employee)
    && normalizeEmployeeId(request?.employeeId) === normalizeEmployeeId(employee.employeeId)
    && (!request.employeeEmail || normalizeEmail(request.employeeEmail) === normalizeEmail(employee.email))
    && (!request.accountId || request.accountId === employee.accountId);
}

function overlaps(firstStart, firstEnd, secondStart, secondEnd) {
  return firstStart <= secondEnd && secondStart <= firstEnd;
}

function makeId() {
  return globalThis.crypto?.randomUUID?.()
    || `leave-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function saveRequests(storage, raw, requests) {
  if (raw !== null) {
    try {
      const backupKey = storage.getItem(LEAVE_BACKUP_STORAGE_KEY) === null
        ? LEAVE_BACKUP_STORAGE_KEY
        : `${LEAVE_BACKUP_STORAGE_KEY}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      storage.setItem(backupKey, raw);
    } catch {
      throw new Error("Could not back up leave requests; existing data was preserved.");
    }
  }
  try {
    storage.setItem(LEAVE_STORAGE_KEY, JSON.stringify(requests));
  } catch {
    throw new Error("Could not save leave requests; existing data was preserved.");
  }
}

export function submitLeaveRequest(actor, employee, input, storageArg) {
  assertEmployeeIdentity(actor, employee);
  const errors = validateLeaveRequest(input);
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
  const storage = getStorage(storageArg);
  const { raw, requests } = parseRequests(storage);
  const statuses = parseStatuses(storage);
  const normalizedId = normalizeEmployeeId(employee.employeeId);
  const normalizedEmail = normalizeEmail(employee.email);
  const conflict = requests.some((request) => {
    const status = request.leaveSchema === 1
      ? request.status || "Pending"
      : statuses[request.id] || request.status || "Pending";
    const requestIdMatches = normalizeEmployeeId(request.employeeId) === normalizedId
      && (!request.employeeEmail || normalizeEmail(request.employeeEmail) === normalizedEmail);
    const startDate = request.startDate || request.from || "";
    const endDate = request.endDate || request.to || "";
    return requestIdMatches
      && ["Pending", "Approved"].includes(status)
      && isValidDate(startDate)
      && isValidDate(endDate)
      && overlaps(input.startDate, input.endDate, startDate, endDate);
  });
  if (conflict) throw new Error("This request overlaps an existing pending or approved leave request.");

  const days = Math.floor(
    (new Date(`${input.endDate}T00:00:00.000Z`) - new Date(`${input.startDate}T00:00:00.000Z`))
      / 86400000,
  ) + 1;
  const request = {
    id: makeId(),
    leaveSchema: 1,
    employeeId: employee.employeeId,
    employeeEmail: employee.email,
    accountId: employee.accountId || "",
    fullName: employee.fullName,
    department: employee.department || "",
    type: input.type,
    startDate: input.startDate,
    endDate: input.endDate,
    from: input.startDate,
    to: input.endDate,
    days,
    reason: input.reason.trim(),
    status: "Pending",
    rejectionReason: "",
    createdAt: new Date().toISOString(),
  };
  saveRequests(storage, raw, [...requests, request]);
  return request;
}

export function decideLeaveRequest(actor, requestId, status, rejectionReason = "", storageArg) {
  if (actor?.role !== "Admin") throw new Error("Only Admin can review leave requests.");
  if (!["Approved", "Rejected"].includes(status)) throw new Error("Choose Approved or Rejected.");
  if (String(rejectionReason || "").length > 2000) throw new Error("Rejection reason must be 2000 characters or fewer.");
  const storage = getStorage(storageArg);
  const { raw, requests } = parseRequests(storage);
  const statuses = parseStatuses(storage);
  const index = requests.findIndex((request) => String(request.id) === String(requestId));
  if (index < 0) throw new Error("Leave request was not found.");
  const previousStatus = requests[index].leaveSchema === 1
    ? requests[index].status || "Pending"
    : statuses[requests[index].id] || requests[index].status || "Pending";
  if (previousStatus !== "Pending") throw new Error("Only pending leave requests can be reviewed.");
  const updated = requests.map((request, requestIndex) => requestIndex === index
    ? {
        ...request,
        leaveSchema: 1,
        status,
        rejectionReason: status === "Rejected" ? String(rejectionReason || "").trim() : "",
      }
    : request);
  saveRequests(storage, raw, updated);
  return {
    ...updated[index],
    startDate: updated[index].startDate || updated[index].from || "",
    endDate: updated[index].endDate || updated[index].to || "",
    rejectionReason: updated[index].rejectionReason || "",
  };
}
