import { EMPLOYEE_STORAGE_KEY } from "../constants/appConstants";
import { SEED_EMPLOYEES } from "../data/employees";

export function loadEmployees() {
  const saved = localStorage.getItem(EMPLOYEE_STORAGE_KEY);
  if (!saved) return SEED_EMPLOYEES;
  return JSON.parse(saved);
}

export function saveEmployees(employees) {
  localStorage.setItem(EMPLOYEE_STORAGE_KEY, JSON.stringify(employees));
}
