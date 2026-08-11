import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAnalytics,
  employeesToCsv,
  filterEmployees,
  sortEmployees,
  validateEmployee,
} from "./employeeUtils.js";

const employees = [
  { id: 1, fullName: "Aarav Sharma", email: "aarav@company.com", phone: "9876543210", employeeId: "EMP-001", department: "Frontend", designation: "React Developer", dateOfJoining: "2025-05-10", salary: 25000 },
  { id: 2, fullName: "Sneha Patil", email: "sneha@company.com", phone: "8765432109", employeeId: "EMP-002", department: "Backend", designation: "Node Developer", dateOfJoining: "2025-04-18", salary: 30000 },
];

test("filters employees by search term and department", () => {
  assert.equal(filterEmployees(employees, "react", "All").length, 1);
  assert.equal(filterEmployees(employees, "", "Backend")[0].fullName, "Sneha Patil");
});

test("sorts employees by salary", () => {
  const sorted = sortEmployees(employees, { key: "salary", direction: "desc" });
  assert.equal(sorted[0].salary, 30000);
});

test("validates duplicate employee identity fields", () => {
  const errors = validateEmployee(
    { ...employees[0], id: 3, email: "sneha@company.com", employeeId: "EMP-002" },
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
  const csv = employeesToCsv([{ ...employees[0], fullName: 'Aarav "AJ" Sharma' }]);
  assert.match(csv, /"Aarav ""AJ"" Sharma"/);
});
