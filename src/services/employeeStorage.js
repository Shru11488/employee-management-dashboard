import {
  DATA_VERSION,
  DATA_VERSION_STORAGE_KEY,
  EMPLOYEE_BACKUP_STORAGE_KEY,
  EMPLOYEE_STORAGE_KEY,
} from "../constants/appConstants.js";

function getStorage(storage) {
  return storage || (typeof localStorage === "undefined" ? null : localStorage);
}

export function loadEmployees() {
  return loadEmployeesWithStorage();
}

export function loadEmployeesWithStorage(storage) {
  const target = getStorage(storage);
  if (!target) throw new Error("Browser storage is unavailable.");

  let saved;
  try {
    saved = target.getItem(EMPLOYEE_STORAGE_KEY);
  } catch {
    throw new Error("Could not read employee data.");
  }

  if (saved === null) return [];

  let parsed;
  try {
    parsed = JSON.parse(saved);
  } catch {
    throw new Error("Employee storage contains malformed JSON.");
  }
  if (!Array.isArray(parsed)) throw new Error("Employee storage contains invalid data.");

  const migrated = migrateEmployees(parsed);
  const migratedValue = JSON.stringify(migrated);
  if (migratedValue !== saved) {
    backupValue(target, EMPLOYEE_BACKUP_STORAGE_KEY, saved);
    try {
      target.setItem(EMPLOYEE_STORAGE_KEY, migratedValue);
    } catch {
      throw new Error("Could not save migrated employee data. The original data is unchanged.");
    }
  }
  if (parsed.length && target.getItem(DATA_VERSION_STORAGE_KEY) !== String(DATA_VERSION)) {
    try {
      target.setItem(DATA_VERSION_STORAGE_KEY, String(DATA_VERSION));
    } catch {
      throw new Error("Could not update the employee data version.");
    }
  }
  return migrated;
}

export function migrateEmployees(employees) {
  if (!Array.isArray(employees)) throw new Error("Employee data must be an array.");
  const seenIds = new Set();
  const seenEmails = new Set();
  return employees.map((employee) => {
    if (!employee || typeof employee !== "object" || Array.isArray(employee)) {
      throw new Error("Employee storage contains an invalid record; original data was preserved.");
    }
    const employeeId = String(employee.employeeId || "").trim().toUpperCase();
    const email = String(employee.email || "").trim().toLowerCase();
    if (!employeeId || !email) {
      throw new Error("An employee record is missing its ID or email; original data was preserved.");
    }
    if (seenIds.has(employeeId) || seenEmails.has(email)) {
      throw new Error("Duplicate employee IDs or emails were found; original data was preserved.");
    }
    seenIds.add(employeeId);
    seenEmails.add(email);
    return {
      ...employee,
      employeeId,
      email,
      accountStatus: employee.accountStatus === "registered" ? "registered" : "not_registered",
      accountCreatedAt: employee.accountStatus === "registered" ? (employee.accountCreatedAt || null) : null,
      accountId: employee.accountStatus === "registered" && employee.accountId
        ? String(employee.accountId)
        : "",
    };
  });
}

function backupValue(storage, key, value) {
  const existing = storage.getItem(key);
  if (existing === null) {
    storage.setItem(key, value);
    return;
  }
  if (existing === value) return;

  let suffix = 1;
  let migrationKey = `${key}-migration-${suffix}`;
  while (storage.getItem(migrationKey) !== null) {
    suffix += 1;
    migrationKey = `${key}-migration-${suffix}`;
  }
  storage.setItem(migrationKey, value);
}

export function saveEmployees(employees) {
  return saveEmployeesWithStorage(employees);
}

export function saveEmployeesWithStorage(employees, storage) {
  const target = getStorage(storage);
  if (!target) throw new Error("Browser storage is unavailable.");
  if (!Array.isArray(employees)) throw new Error("Employee data must be an array.");
  target.setItem(EMPLOYEE_STORAGE_KEY, JSON.stringify(employees));
  target.setItem(DATA_VERSION_STORAGE_KEY, String(DATA_VERSION));
  return true;
}
