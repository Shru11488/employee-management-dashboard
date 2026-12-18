import { TASK_BACKUP_STORAGE_KEY, TASK_STORAGE_KEY } from "../constants/appConstants.js";

export const TASK_STATUSES = ["To Do", "In Progress", "Blocked", "Completed"];
export const TASK_PRIORITIES = ["Low", "Medium", "High", "Urgent"];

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

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validateTaskFields(fields, assignee) {
  const title = typeof fields?.title === "string" ? fields.title.trim() : "";
  const description = typeof fields?.description === "string" ? fields.description.trim() : "";
  const instructions = typeof fields?.instructions === "string" ? fields.instructions : "";
  if (!title) throw new Error("Enter a task title.");
  if (!description) throw new Error("Enter a task description.");
  if (!String(assignee?.employeeId || "").trim() || !String(assignee?.email || "").trim()) {
    throw new Error("Assign the task to an employee profile.");
  }
  if (!TASK_PRIORITIES.includes(fields.priority)) throw new Error("Choose a valid task priority.");
  if (!isValidDate(fields.startDate)) throw new Error("Choose a valid start date.");
  if (!isValidDate(fields.dueDate)) throw new Error("Choose a valid due date.");
  if (fields.dueDate < fields.startDate) throw new Error("Due date cannot be before the start date.");
  if (title.length > 120) throw new Error("Task title must be 120 characters or fewer.");
  if (description.length > 5000) throw new Error("Description must be 5000 characters or fewer.");
  if (instructions.length > 5000) throw new Error("Instructions must be 5000 characters or fewer.");
}

function parseTasks(storage) {
  let raw;
  try {
    raw = storage.getItem(TASK_STORAGE_KEY);
  } catch {
    throw new Error("Could not read task data.");
  }
  if (raw === null) return { raw, tasks: [] };
  let tasks;
  try {
    tasks = JSON.parse(raw);
  } catch {
    throw new Error("Task storage contains malformed JSON; existing data was preserved.");
  }
  if (!Array.isArray(tasks)
    || tasks.some((task) => !task || typeof task !== "object" || Array.isArray(task)
      || !String(task.id || "").trim()
      || !String(task.employeeId || "").trim()
      || !String(task.employeeEmail || "").trim()
      || !TASK_STATUSES.includes(task.status)
      || !TASK_PRIORITIES.includes(task.priority)
      || !Array.isArray(task.discussions)
      || task.discussions.some((query) => !query || typeof query !== "object" || Array.isArray(query)
        || !String(query.id || "").trim()
        || !String(query.question || "").trim()
        || !Array.isArray(query.replies)))) {
    throw new Error("Task storage contains invalid records; existing data was preserved.");
  }
  if (new Set(tasks.map((task) => String(task.id))).size !== tasks.length) {
    throw new Error("Task storage contains duplicate IDs; existing data was preserved.");
  }
  return { raw, tasks };
}

function saveTasks(storage, raw, tasks) {
  if (raw !== null) {
    try {
      const backupKey = storage.getItem(TASK_BACKUP_STORAGE_KEY) === null
        ? TASK_BACKUP_STORAGE_KEY
        : `${TASK_BACKUP_STORAGE_KEY}-${Date.now()}-${makeId("recovery")}`;
      storage.setItem(backupKey, raw);
    } catch {
      throw new Error("Could not back up task data; existing data was preserved.");
    }
  }
  try {
    storage.setItem(TASK_STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    throw new Error("Could not save task data; existing data was preserved.");
  }
}

function makeId(prefix) {
  return globalThis.crypto?.randomUUID?.()
    || `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function requireAdmin(actor) {
  if (actor?.role !== "Admin") throw new Error("Only Admin can manage task details.");
}

function matchesEmployee(task, actor) {
  return actor?.role === "Employee"
    && normalizeEmployeeId(task.employeeId) === normalizeEmployeeId(actor.employeeId)
    && normalizeEmail(task.employeeEmail) === normalizeEmail(actor.email)
    && (!task.accountId || task.accountId === actor.accountId);
}

function requireAssignedTask(task, actor) {
  if (!task || !matchesEmployee(task, actor)) {
    throw new Error("You can only access tasks assigned to your employee account.");
  }
}

function actorRecord(actor) {
  return {
    employeeId: actor.employeeId,
    employeeEmail: actor.email,
    accountId: actor.accountId || "",
    name: actor.name || "Employee",
  };
}

function recordStatusChange(task, status, actor) {
  return {
    ...task,
    status,
    updatedAt: new Date().toISOString(),
    history: [
      ...(Array.isArray(task.history) ? task.history : []),
      { status, role: actor.role, actorName: actor.name || actor.role, createdAt: new Date().toISOString() },
    ],
  };
}

export function loadTasks(storageArg) {
  return parseTasks(getStorage(storageArg)).tasks;
}

export function loadEmployeeTasks(actor, storageArg) {
  if (actor?.role !== "Employee"
    || !normalizeEmployeeId(actor.employeeId)
    || !normalizeEmail(actor.email)
    || !String(actor.accountId || "")) {
    throw new Error("A valid employee account is required to load personal tasks.");
  }
  return loadTasks(storageArg).filter((task) => matchesEmployee(task, actor));
}

export function isTaskAssignedToEmployee(task, actor) {
  return matchesEmployee(task, actor);
}

export function createTask(actor, fields, assignee, storageArg) {
  requireAdmin(actor);
  validateTaskFields(fields, assignee);
  const storage = getStorage(storageArg);
  const { raw, tasks } = parseTasks(storage);
  const task = recordStatusChange({
    id: makeId("task"),
    title: fields.title.trim(),
    description: fields.description.trim(),
    instructions: String(fields.instructions || "").trim(),
    employeeId: String(assignee.employeeId).trim(),
    employeeEmail: String(assignee.email).trim(),
    accountId: String(assignee.accountId || ""),
    employeeName: String(assignee.fullName || "").trim(),
    department: String(assignee.department || "").trim(),
    priority: fields.priority,
    startDate: fields.startDate,
    dueDate: fields.dueDate,
    status: "To Do",
    discussions: [],
    history: [],
    createdAt: new Date().toISOString(),
  }, "To Do", actor);
  saveTasks(storage, raw, [...tasks, task]);
  return task;
}

export function editTask(actor, taskId, fields, assignee, storageArg) {
  requireAdmin(actor);
  validateTaskFields(fields, assignee);
  const storage = getStorage(storageArg);
  const { raw, tasks } = parseTasks(storage);
  const index = tasks.findIndex((task) => String(task.id) === String(taskId));
  if (index < 0) throw new Error("Task was not found.");
  const current = tasks[index];
  const status = fields.status || current.status;
  if (!TASK_STATUSES.includes(status)) throw new Error("Choose a valid task status.");
  const next = {
    ...current,
    title: fields.title.trim(),
    description: fields.description.trim(),
    instructions: String(fields.instructions || "").trim(),
    employeeId: String(assignee.employeeId).trim(),
    employeeEmail: String(assignee.email).trim(),
    accountId: String(assignee.accountId || ""),
    employeeName: String(assignee.fullName || "").trim(),
    department: String(assignee.department || "").trim(),
    priority: fields.priority,
    startDate: fields.startDate,
    dueDate: fields.dueDate,
    updatedAt: new Date().toISOString(),
  };
  const updated = status === current.status
    ? next
    : recordStatusChange(next, status, actor);
  const result = tasks.map((task, taskIndex) => taskIndex === index ? updated : task);
  saveTasks(storage, raw, result);
  return updated;
}

export function deleteTask(actor, taskId, storageArg) {
  requireAdmin(actor);
  const storage = getStorage(storageArg);
  const { raw, tasks } = parseTasks(storage);
  if (!tasks.some((task) => String(task.id) === String(taskId))) {
    throw new Error("Task was not found.");
  }
  saveTasks(storage, raw, tasks.filter((task) => String(task.id) !== String(taskId)));
}

export function updateTaskStatus(actor, taskId, status, storageArg) {
  if (actor?.role !== "Employee") throw new Error("Only the assigned employee can update task status.");
  if (!TASK_STATUSES.includes(status)) throw new Error("Choose a valid task status.");
  const storage = getStorage(storageArg);
  const { raw, tasks } = parseTasks(storage);
  const index = tasks.findIndex((task) => String(task.id) === String(taskId));
  requireAssignedTask(tasks[index], actor);
  const updated = recordStatusChange(tasks[index], status, actor);
  saveTasks(storage, raw, tasks.map((task, taskIndex) => taskIndex === index ? updated : task));
  return updated;
}

export function submitTaskQuery(actor, taskId, question, storageArg) {
  if (actor?.role !== "Employee") throw new Error("Only an assigned employee can submit a task query.");
  const body = String(question || "").trim();
  if (!body) throw new Error("Enter a question or describe the issue.");
  if (body.length > 2000) throw new Error("Task queries must be 2000 characters or fewer.");
  const storage = getStorage(storageArg);
  const { raw, tasks } = parseTasks(storage);
  const index = tasks.findIndex((task) => String(task.id) === String(taskId));
  requireAssignedTask(tasks[index], actor);
  const query = {
    id: makeId("query"),
    question: body,
    employee: actorRecord(actor),
    createdAt: new Date().toISOString(),
    replies: [],
  };
  const updated = { ...tasks[index], discussions: [...tasks[index].discussions, query] };
  saveTasks(storage, raw, tasks.map((task, taskIndex) => taskIndex === index ? updated : task));
  return query;
}

export function replyToTaskQuery(actor, taskId, queryId, reply, storageArg) {
  requireAdmin(actor);
  const body = String(reply || "").trim();
  if (!body) throw new Error("Enter a reply.");
  if (body.length > 2000) throw new Error("Replies must be 2000 characters or fewer.");
  const storage = getStorage(storageArg);
  const { raw, tasks } = parseTasks(storage);
  const taskIndex = tasks.findIndex((task) => String(task.id) === String(taskId));
  if (taskIndex < 0) throw new Error("Task was not found.");
  const task = tasks[taskIndex];
  const queryIndex = task.discussions.findIndex((query) => String(query.id) === String(queryId));
  if (queryIndex < 0) throw new Error("Task query was not found.");
  const replyRecord = {
    id: makeId("reply"),
    body,
    author: { role: "Admin", name: actor.name || "Admin", email: actor.email || "" },
    createdAt: new Date().toISOString(),
  };
  const discussions = task.discussions.map((item, index) => index === queryIndex
    ? { ...item, replies: [...item.replies, replyRecord] }
    : item);
  const updated = { ...task, discussions };
  saveTasks(storage, raw, tasks.map((item, index) => index === taskIndex ? updated : item));
  return replyRecord;
}

export function taskMetrics(tasks, today = new Date().toISOString().slice(0, 10)) {
  const metrics = {
    total: tasks.length,
    "To Do": 0,
    "In Progress": 0,
    Blocked: 0,
    Completed: 0,
    overdue: 0,
    completionPercentage: 0,
    unansweredQueries: 0,
  };
  for (const task of tasks) {
    if (TASK_STATUSES.includes(task.status)) metrics[task.status] += 1;
    if (task.status !== "Completed" && isValidDate(task.dueDate) && task.dueDate < today) metrics.overdue += 1;
    metrics.unansweredQueries += (task.discussions || []).filter((query) => query.replies.length === 0).length;
  }
  metrics.completionPercentage = metrics.total
    ? Math.round((metrics.Completed / metrics.total) * 100)
    : 0;
  return metrics;
}

export function employeeTaskMetrics(tasks, actor, today = new Date().toISOString().slice(0, 10)) {
  if (actor?.role !== "Employee") return taskMetrics([]);
  return taskMetrics(tasks.filter((task) => matchesEmployee(task, actor)), today);
}
