import {
  EMPLOYEE_ACCOUNT_STORAGE_KEY,
  EMPLOYEE_STORAGE_KEY,
} from "../constants/appConstants.js";

export function getStorage() {
  return typeof localStorage === "undefined" ? null : localStorage;
}

export function buildDataExport(employees, accounts) {
  return {
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    originWarning: "Browser-local data; password hashes are sensitive and must not be shared.",
    employees,
    accounts: accounts.map((account) => Object.fromEntries(
      Object.entries(account).filter(([key]) =>
        !/^(password|plainpassword|passwordplaintext|confirmpassword)$/i.test(key),
      ),
    )),
  };
}

export function validateDataImport(payload) {
  const errors = [];
  if (!payload || typeof payload !== "object") return { valid: false, errors: ["Import must be a JSON object."], preview: null };
  if (!Array.isArray(payload.employees)) errors.push("employees must be an array.");
  if (!Array.isArray(payload.accounts)) errors.push("accounts must be an array.");
  if (errors.length) return { valid: false, errors, preview: null };

  const employeeIds = new Set();
  const employeeEmails = new Set();
  const accountIds = new Set();
  const accountEmails = new Set();
  const employeeDuplicates = [];
  const accountDuplicates = [];

  payload.employees.forEach((employee) => {
    if (!employee || typeof employee !== "object") {
      errors.push("Employee records must be objects.");
      return;
    }
    const id = String(employee.employeeId || "").trim().toUpperCase();
    const email = String(employee.email || "").trim().toLowerCase();
    if (!id || !email) errors.push("Every employee needs an employee ID and email.");
    if (employeeIds.has(id)) employeeDuplicates.push(id);
    if (employeeEmails.has(email)) employeeDuplicates.push(email);
    if (id) employeeIds.add(id);
    if (email) employeeEmails.add(email);
  });

  payload.accounts.forEach((account) => {
    if (!account || typeof account !== "object") {
      errors.push("Account records must be objects.");
      return;
    }
    const id = String(account.accountId || account.id || "").trim();
    const employeeId = String(account.employeeId || "").trim().toUpperCase();
    const email = String(account.email || "").trim().toLowerCase();
    if (!id || !employeeId || !email) {
      errors.push("Every account needs an account ID, employee ID, and email.");
    }
    if (Object.keys(account).some((key) => /^(password|plainpassword|passwordplaintext|confirmpassword)$/i.test(key))) {
      errors.push("Plaintext passwords cannot be imported.");
    }
    if (Boolean(account.passwordHash) !== Boolean(account.passwordSalt)) {
      errors.push("An account must include both its password hash and salt.");
    }
    if (accountIds.has(id)) accountDuplicates.push(id);
    if (accountEmails.has(email)) accountDuplicates.push(email);
    if (id) accountIds.add(id);
    if (email) accountEmails.add(email);
  });

  const preview = {
    employeeCount: payload.employees.length,
    accountCount: payload.accounts.length,
    employeeDuplicates: [...new Set(employeeDuplicates)],
    accountDuplicates: [...new Set(accountDuplicates)],
  };
  if (employeeDuplicates.length) errors.push("Duplicate employee IDs or emails were found.");
  if (accountDuplicates.length) errors.push("Duplicate account IDs or emails were found.");
  return { valid: errors.length === 0, errors, preview };
}

export function exportData(employees, accounts) {
  const storage = getStorage();
  if (!storage) throw new Error("Browser storage is unavailable.");
  const payload = buildDataExport(employees, accounts);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `employee-data-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
  return payload;
}

function readStoredArray(storage, key, label) {
  let saved;
  try {
    saved = storage.getItem(key);
  } catch {
    throw new Error(`Could not read existing ${label} data.`);
  }
  if (saved === null) return { saved, records: [] };
  let records;
  try {
    records = JSON.parse(saved);
  } catch {
    throw new Error(`Existing ${label} data is malformed and was not changed.`);
  }
  if (!Array.isArray(records)) throw new Error(`Existing ${label} data is invalid and was not changed.`);
  return { saved, records };
}

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function mergeRecords(current, incoming, keyOf, identityKeys, label) {
  const merged = [...current];
  for (const record of incoming) {
    const collisions = merged.filter((existing) =>
      identityKeys.some((key) => keyOf(existing, key) && keyOf(existing, key) === keyOf(record, key)),
    );
    if (!collisions.length) {
      merged.push(record);
      continue;
    }
    if (collisions.length === 1 && stableStringify(collisions[0]) === stableStringify(record)) continue;
    throw new Error(`Imported ${label} conflicts with an existing record; existing data was preserved.`);
  }
  return merged;
}

export function restoreData(payload) {
  const validation = validateDataImport(payload);
  if (!validation.valid) throw new Error(validation.errors.join(" "));
  const storage = getStorage();
  if (!storage) throw new Error("Browser storage is unavailable.");

  const employeeData = readStoredArray(storage, EMPLOYEE_STORAGE_KEY, "employee");
  const accountData = readStoredArray(storage, EMPLOYEE_ACCOUNT_STORAGE_KEY, "account");
  const existingValidation = validateDataImport({
    employees: employeeData.records,
    accounts: accountData.records,
  });
  if (!existingValidation.valid) {
    throw new Error(`Existing data is invalid and was not changed. ${existingValidation.errors.join(" ")}`);
  }
  const employees = mergeRecords(
    employeeData.records,
    payload.employees,
    (record, key) => key === "employeeId"
      ? String(record.employeeId || "").trim().toUpperCase()
      : String(record.email || "").trim().toLowerCase(),
    ["employeeId", "email"],
    "employee",
  );
  const accounts = mergeRecords(
    accountData.records,
    payload.accounts,
    (record, key) => key === "accountId"
      ? String(record.accountId || record.id || "").trim()
      : key === "employeeId"
        ? String(record.employeeId || "").trim().toUpperCase()
        : String(record.email || "").trim().toLowerCase(),
    ["accountId", "employeeId", "email"],
    "account",
  );
  const combinedValidation = validateDataImport({ employees, accounts });
  if (!combinedValidation.valid) {
    throw new Error(combinedValidation.errors.join(" "));
  }

  try {
    storage.setItem(`${EMPLOYEE_STORAGE_KEY}-restore-backup`, employeeData.saved ?? "[]");
    storage.setItem(`${EMPLOYEE_ACCOUNT_STORAGE_KEY}-restore-backup`, accountData.saved ?? "[]");
  } catch {
    throw new Error("Could not create a recovery backup; no data was restored.");
  }

  let employeesSaved = false;
  try {
    storage.setItem(EMPLOYEE_STORAGE_KEY, JSON.stringify(employees));
    employeesSaved = true;
    storage.setItem(EMPLOYEE_ACCOUNT_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    if (employeesSaved) {
      try {
        if (employeeData.saved === null) storage.removeItem(EMPLOYEE_STORAGE_KEY);
        else storage.setItem(EMPLOYEE_STORAGE_KEY, employeeData.saved);
      } catch {
        throw new Error("Restore was interrupted and employee data could not be rolled back. Recovery backups are available in this browser.");
      }
    }
    throw new Error("Could not save restored data. No imported records were applied; recovery backups are available in this browser.");
  }
  return { employees, accounts };
}
