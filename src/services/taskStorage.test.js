import test from "node:test";
import assert from "node:assert/strict";
import {
  createTask,
  deleteTask,
  editTask,
  employeeTaskMetrics,
  isTaskAssignedToEmployee,
  loadEmployeeTasks,
  loadTasks,
  replyToTaskQuery,
  submitTaskQuery,
  taskMetrics,
  updateTaskStatus,
} from "./taskStorage.js";
import { TASK_BACKUP_STORAGE_KEY, TASK_STORAGE_KEY } from "../constants/appConstants.js";

function createStorage(entries = []) {
  const values = new Map(entries);
  return {
    values,
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
  };
}

const admin = { role: "Admin", name: "Admin", email: "admin@company.com" };
const employee = {
  role: "Employee",
  name: "Employee One",
  employeeId: "EMP-101",
  email: "one@company.com",
  accountId: "account-101",
};
const employeeProfile = {
  fullName: employee.name,
  employeeId: employee.employeeId,
  email: employee.email,
  accountId: employee.accountId,
  department: "QA",
};
const fields = {
  title: "Verify leave workflow",
  description: "Test the submitted leave request workflow.",
  instructions: "Use the staging browser.",
  priority: "High",
  startDate: "2026-12-18",
  dueDate: "2026-12-28",
  status: "To Do",
};

test("Admin creates tasks and employee identity is saved for assignment", () => {
  const storage = createStorage();
  const task = createTask(admin, fields, employeeProfile, storage);
  assert.equal(task.title, fields.title);
  assert.equal(task.employeeId, employee.employeeId);
  assert.equal(task.employeeEmail, employee.email);
  assert.equal(task.accountId, employee.accountId);
  assert.deepEqual(task.discussions, []);
  assert.equal(loadTasks(storage).length, 1);
  assert.throws(() => createTask(employee, fields, employeeProfile, storage), /Only Admin/);
});

test("Admin edits and deletes tasks while preserving a recoverable storage backup", () => {
  const storage = createStorage();
  const task = createTask(admin, fields, employeeProfile, storage);
  const edited = editTask(admin, task.id, {
    ...fields,
    title: "Updated task",
    priority: "Urgent",
    dueDate: "2026-12-30",
    status: "In Progress",
  }, employeeProfile, storage);
  assert.equal(edited.title, "Updated task");
  assert.equal(edited.status, "In Progress");
  assert.equal(edited.priority, "Urgent");
  assert.equal(edited.history.length, 2);
  const originalSnapshot = storage.getItem(TASK_STORAGE_KEY);
  deleteTask(admin, task.id, storage);
  assert.deepEqual(loadTasks(storage), []);
  assert.equal(JSON.parse(storage.getItem(TASK_BACKUP_STORAGE_KEY))[0].id, task.id);
  assert.notEqual(storage.getItem(TASK_STORAGE_KEY), originalSnapshot);
});

test("tasks require valid assignment, priority, and date ordering", () => {
  const storage = createStorage();
  assert.throws(() => createTask(employee, fields, employeeProfile, storage), /Only Admin/);
  assert.throws(() => createTask(admin, { ...fields, priority: "Critical" }, employeeProfile, storage), /priority/);
  assert.throws(() => createTask(admin, { ...fields, dueDate: "2026-12-17" }, employeeProfile, storage), /Due date/);
  assert.throws(() => createTask(admin, fields, null, storage), /Assign the task/);
  assert.deepEqual(loadTasks(storage), []);
});

test("Admin can reassign an existing task without discarding its discussion", () => {
  const storage = createStorage();
  const task = createTask(admin, fields, employeeProfile, storage);
  const query = submitTaskQuery(employee, task.id, "Need clarification.", storage);
  const nextAssignee = { ...employeeProfile, employeeId: "EMP-102", email: "two@company.com", accountId: "account-102" };
  const reassigned = editTask(admin, task.id, fields, nextAssignee, storage);
  assert.equal(reassigned.employeeId, "EMP-102");
  assert.equal(reassigned.employeeEmail, "two@company.com");
  assert.equal(reassigned.discussions[0].id, query.id);
  assert.equal(loadEmployeeTasks({ role: "Employee", employeeId: "EMP-102", email: "two@company.com", accountId: "account-102" }, storage).length, 1);
  assert.equal(loadEmployeeTasks(employee, storage).length, 0);
});

test("employees can see and update only tasks assigned to their exact identity", () => {
  const storage = createStorage();
  const ownTask = createTask(admin, fields, employeeProfile, storage);
  const otherProfile = { ...employeeProfile, employeeId: "EMP-102", email: "two@company.com", accountId: "account-102" };
  const otherTask = createTask(admin, { ...fields, title: "Other employee task" }, otherProfile, storage);
  assert.equal(isTaskAssignedToEmployee(ownTask, employee), true);
  assert.equal(isTaskAssignedToEmployee(otherTask, employee), false);
  assert.deepEqual(loadEmployeeTasks(employee, storage).map((task) => task.id), [ownTask.id]);
  assert.throws(() => updateTaskStatus(employee, otherTask.id, "Completed", storage), /only access tasks/);
  assert.throws(() => updateTaskStatus(employee, ownTask.id, "Unknown", storage), /valid task status/);
  const updated = updateTaskStatus(employee, ownTask.id, "In Progress", storage);
  assert.equal(updated.status, "In Progress");
  assert.throws(() => editTask(employee, ownTask.id, fields, employeeProfile, storage), /Only Admin/);
  assert.throws(() => deleteTask(employee, ownTask.id, storage), /Only Admin/);
});

test("task queries and Admin replies are task-scoped, attributed, and persist across edits", () => {
  const storage = createStorage();
  const task = createTask(admin, fields, employeeProfile, storage);
  const query = submitTaskQuery(employee, task.id, "The acceptance criteria are unclear.", storage);
  assert.equal(query.employee.employeeId, employee.employeeId);
  assert.equal(query.replies.length, 0);
  assert.equal(taskMetrics(loadTasks(storage)).unansweredQueries, 1);
  assert.throws(() => submitTaskQuery({ ...employee, employeeId: "EMP-102" }, task.id, "Not my task", storage), /only access tasks/);
  assert.throws(() => replyToTaskQuery(employee, task.id, query.id, "Reply", storage), /Only Admin/);
  const reply = replyToTaskQuery(admin, task.id, query.id, "Please use the revised checklist.", storage);
  assert.equal(reply.author.role, "Admin");
  const taskBeforeEdit = loadTasks(storage)[0];
  const edited = editTask(admin, task.id, { ...fields, description: "Updated details." }, employeeProfile, storage);
  assert.deepEqual(edited.discussions, taskBeforeEdit.discussions);
  const reloaded = loadTasks(storage)[0];
  assert.equal(reloaded.discussions[0].replies[0].body, "Please use the revised checklist.");
  assert.equal(taskMetrics(reloaded ? [reloaded] : []).unansweredQueries, 0);
});

test("task metrics use saved task statuses, due dates, and actual discussion records", () => {
  const storage = createStorage();
  const assigned = [
    { ...employeeProfile, employeeId: "EMP-101", email: "one@company.com", accountId: "account-101" },
    { ...employeeProfile, employeeId: "EMP-102", email: "two@company.com", accountId: "account-102" },
  ];
  const todo = createTask(admin, { ...fields, startDate: "2026-12-10", dueDate: "2026-12-17" }, assigned[0], storage);
  const completed = createTask(admin, { ...fields, title: "Done", startDate: "2026-12-10", dueDate: "2026-12-17" }, assigned[0], storage);
  editTask(admin, completed.id, { ...fields, title: "Done", startDate: "2026-12-10", dueDate: "2026-12-17", status: "Completed" }, assigned[0], storage);
  const blocked = createTask(admin, { ...fields, title: "Blocked", startDate: "2026-12-10", dueDate: "2026-12-17" }, assigned[1], storage);
  updateTaskStatus({ ...employee, employeeId: "EMP-102", email: "two@company.com", accountId: "account-102" }, blocked.id, "Blocked", storage);
  const metrics = taskMetrics([todo, ...loadTasks(storage).filter((task) => task.id !== todo.id)], "2026-12-18");
  assert.equal(metrics.total, 3);
  assert.equal(metrics["To Do"], 1);
  assert.equal(metrics.Blocked, 1);
  assert.equal(metrics.Completed, 1);
  assert.equal(metrics.overdue, 2);
  assert.equal(metrics.completionPercentage, 33);
  assert.equal(employeeTaskMetrics(loadTasks(storage), employee, "2026-12-18").total, 2);
});

test("malformed task storage is reported and never replaced", () => {
  const storage = createStorage([[TASK_STORAGE_KEY, "not json"]]);
  assert.throws(() => loadTasks(storage), /malformed JSON/);
  assert.throws(() => createTask(admin, fields, employeeProfile, storage), /malformed JSON/);
  assert.equal(storage.getItem(TASK_STORAGE_KEY), "not json");
});
