import {
  EMPLOYEE_ACCOUNT_BACKUP_STORAGE_KEY,
  EMPLOYEE_ACCOUNT_STORAGE_KEY,
  USERS,
} from "../constants/appConstants.js";

function getStorage(storageArg) {
  return storageArg || (typeof localStorage === "undefined" ? null : localStorage);
}

function normalizeEmployeeId(value) {
  return String(value || "").trim().toUpperCase();
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function getAccountId(account) {
  return String(account?.accountId || account?.id || "").trim();
}

export function loadEmployeeAccounts(storageArg) {
  const storage = getStorage(storageArg);
  if (!storage) throw new Error("Browser storage is unavailable.");
  let saved;
  try {
    saved = storage.getItem(EMPLOYEE_ACCOUNT_STORAGE_KEY);
  } catch {
    throw new Error("Could not read employee account data.");
  }
  if (saved === null) return [];
  let parsed;
  try {
    parsed = JSON.parse(saved);
  } catch {
    throw new Error("Employee account storage contains malformed JSON.");
  }
  if (!Array.isArray(parsed)) throw new Error("Employee account storage contains invalid data.");
  if (parsed.some((account) => !account || typeof account !== "object" || Array.isArray(account))) {
    throw new Error("Employee account storage contains an invalid record; original data was preserved.");
  }
  try {
    if (storage.getItem(EMPLOYEE_ACCOUNT_BACKUP_STORAGE_KEY) === null) {
      storage.setItem(EMPLOYEE_ACCOUNT_BACKUP_STORAGE_KEY, saved);
    }
  } catch {
    throw new Error("Could not back up employee account data; original data was preserved.");
  }
  return parsed;
}

export function saveEmployeeAccounts(accounts, storageArg) {
  const storage = getStorage(storageArg);
  if (!storage) throw new Error("Browser storage is unavailable.");
  if (!Array.isArray(accounts)) throw new Error("Employee account data must be an array.");
  storage.setItem(EMPLOYEE_ACCOUNT_STORAGE_KEY, JSON.stringify(accounts));
  return true;
}

export function findAccountByEmail(email, storageArg) {
  const normalized = normalizeEmail(email);
  const matches = loadEmployeeAccounts(storageArg).filter((account) =>
    account.active !== false && normalizeEmail(account.email) === normalized,
  );
  return matches.length === 1 ? matches[0] : null;
}

export function findAccountByEmployeeId(employeeId) {
  const normalized = normalizeEmployeeId(employeeId);
  const matches = loadEmployeeAccounts().filter((account) =>
    account.active !== false && normalizeEmployeeId(account.employeeId) === normalized,
  );
  return matches.length === 1 ? matches[0] : null;
}

export function findAccountByIdentity(employeeId, email, accountId) {
  const normalizedId = normalizeEmployeeId(employeeId);
  const normalizedEmail = normalizeEmail(email);
  const matches = loadEmployeeAccounts().filter((account) =>
    account.active !== false
    && normalizeEmployeeId(account.employeeId) === normalizedId
    && normalizeEmail(account.email) === normalizedEmail
    && getAccountId(account) === accountId,
  );
  return matches.length === 1 ? matches[0] : null;
}

export function getVerifiedEmployeeAccount(employee, accounts) {
  const employeeId = normalizeEmployeeId(employee?.employeeId);
  const email = normalizeEmail(employee?.email);
  if (!employeeId || !email) return null;
  const matches = accounts.filter((account) =>
    account.active !== false
    && normalizeEmployeeId(account.employeeId) === employeeId
    && normalizeEmail(account.email) === email
    && getAccountId(account)
    && account.passwordHash
    && account.passwordSalt,
  );
  return matches.length === 1 && getAccountId(matches[0]) ? matches[0] : null;
}

export function countRegisteredAccounts(accounts) {
  return accounts.filter((account) =>
    account.active !== false
    && normalizeEmployeeId(account.employeeId)
    && normalizeEmail(account.email)
    && getAccountId(account)
    && account.passwordHash
    && account.passwordSalt,
  ).length;
}

export function getEmployeeAccountStatus(employee, accounts) {
  const employeeId = normalizeEmployeeId(employee?.employeeId);
  const email = normalizeEmail(employee?.email);
  const exactMatches = accounts.filter((account) =>
    account.active !== false
    && normalizeEmployeeId(account.employeeId) === employeeId
    && normalizeEmail(account.email) === email
    && getAccountId(account)
    && account.passwordHash
    && account.passwordSalt,
  );
  if (exactMatches.length === 1) return "registered";
  if (exactMatches.length > 1) return "conflict";
  const conflicts = accounts.some((account) =>
    account.active !== false
    && (normalizeEmployeeId(account.employeeId) === employeeId
      || normalizeEmail(account.email) === email)
    && (
      normalizeEmployeeId(account.employeeId) !== employeeId
      || normalizeEmail(account.email) !== email
      || !getAccountId(account)
      || !account.passwordHash
      || !account.passwordSalt
    ),
  );
  return conflicts ? "conflict" : "not_registered";
}

export function applyVerifiedAccountLinks(employees, accounts) {
  return employees.map((employee) => {
    const account = getVerifiedEmployeeAccount(employee, accounts);
    if (account) {
      return {
        ...employee,
        accountStatus: "registered",
        accountId: getAccountId(account),
        accountCreatedAt: employee.accountCreatedAt || account.createdAt || null,
      };
    }
    return {
      ...employee,
      accountStatus: getEmployeeAccountStatus(employee, accounts),
      accountId: "",
    };
  });
}

function bytesToHex(bytes) {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex) {
  return Uint8Array.from(hex.match(/.{1,2}/g)?.map((pair) => parseInt(pair, 16)) || []);
}

export async function hashPassword(password) {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Secure browser cryptography is unavailable.");
  }
  const saltBytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const encoder = new TextEncoder();
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derived = await globalThis.crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      iterations: 100000,
      salt: saltBytes,
    },
    keyMaterial,
    256,
  );
  return { passwordHash: bytesToHex(derived), passwordSalt: bytesToHex(saltBytes) };
}

export async function verifyPassword(password, account) {
  if (!globalThis.crypto?.subtle || !account?.passwordHash || !account?.passwordSalt) return false;
  const encoder = new TextEncoder();
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derived = await globalThis.crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      iterations: 100000,
      salt: hexToBytes(account.passwordSalt),
    },
    keyMaterial,
    256,
  );
  return bytesToHex(derived) === account.passwordHash;
}

export function validateRegistrationEligibility(employees, email, employeeId, storageArg) {
  const normalizedEmail = normalizeEmail(email);
  const normalizedId = normalizeEmployeeId(employeeId);
  if (!normalizedEmail || !normalizedId) {
    return { eligible: false, message: "All fields are required." };
  }
  if (USERS.some((user) => user.role === "Admin" && normalizeEmail(user.email) === normalizedEmail)) {
    return { eligible: false, message: "Admin accounts cannot be created through employee registration." };
  }

  const employee = employees.find((item) =>
    normalizeEmployeeId(item.employeeId) === normalizedId
  );
  if (!employee) {
    return { eligible: false, message: "No employee record found. Please contact your administrator." };
  }
  if (normalizeEmail(employee.email) !== normalizedEmail) {
    return { eligible: false, message: "Email and Employee ID do not match." };
  }
  if (String(employee.status || "Active").trim().toLowerCase() !== "active") {
    return { eligible: false, message: "This employee profile is not active and cannot be registered." };
  }
  if (employee.accountStatus === "conflict") {
    return { eligible: false, message: "An account identity conflict needs administrator review." };
  }
  if (employee.accountStatus === "registered") {
    return { eligible: false, message: "An account has already been registered for this employee." };
  }
  try {
    const accounts = loadEmployeeAccounts(storageArg).filter((account) => account.active !== false);
    const sameIdentity = accounts.some((account) =>
      normalizeEmployeeId(account.employeeId) === normalizedId
      && normalizeEmail(account.email) === normalizedEmail,
    );
    if (sameIdentity) {
      return { eligible: false, message: "An account has already been registered for this employee." };
    }
    if (accounts.some((account) =>
      normalizeEmployeeId(account.employeeId) === normalizedId
      || normalizeEmail(account.email) === normalizedEmail,
    )) {
      return { eligible: false, message: "An account identity conflict needs administrator review." };
    }
  } catch (error) {
    return { eligible: false, message: error instanceof Error ? error.message : "Could not verify account storage." };
  }
  return { eligible: true, employee };
}

export async function createEmployeeAccount(employees, email, employeeId, password, storageArg) {
  const eligibility = validateRegistrationEligibility(employees, email, employeeId, storageArg);
  if (!eligibility.eligible) return { ...eligibility };
  const credentials = await hashPassword(password);
  const randomId = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const accountId = `account-${eligibility.employee.employeeId}-${randomId}`;
  const account = {
    id: accountId,
    accountId,
    employeeId: String(eligibility.employee.employeeId).trim().toUpperCase(),
    email: String(eligibility.employee.email).trim().toLowerCase(),
    active: true,
    createdAt: new Date().toISOString(),
    ...credentials,
  };
  const accounts = loadEmployeeAccounts(storageArg);
  if (accounts.some((item) => item.active !== false && (
    normalizeEmployeeId(item.employeeId) === account.employeeId
    || normalizeEmail(item.email) === account.email
  ))) {
    const sameIdentity = accounts.some((item) =>
      item.active !== false
      && normalizeEmployeeId(item.employeeId) === account.employeeId
      && normalizeEmail(item.email) === account.email,
    );
    return {
      eligible: false,
      message: sameIdentity
        ? "An account has already been registered for this employee."
        : "An account identity conflict needs administrator review.",
    };
  }
  accounts.push(account);
  saveEmployeeAccounts(accounts, storageArg);
  return { eligible: true, account };
}

export async function authenticateEmployee(email, password, storageArg) {
  const account = findAccountByEmail(email, storageArg);
  if (!account || !await verifyPassword(password, account)) return null;
  return account;
}

export function syncEmployeeAccount(previousEmployee, nextEmployee) {
  const accounts = loadEmployeeAccounts();
  const matches = accounts.filter((account) =>
    account.active !== false
    && previousEmployee?.employeeId
    && previousEmployee?.email
    && normalizeEmployeeId(account.employeeId) === normalizeEmployeeId(previousEmployee.employeeId)
    && normalizeEmail(account.email) === normalizeEmail(previousEmployee.email),
  );
  if (matches.length > 1) throw new Error("Multiple accounts match this profile; resolve the conflict before editing.");
  if (!matches.length) return;

  if (
    normalizeEmployeeId(nextEmployee.employeeId) !== normalizeEmployeeId(previousEmployee.employeeId)
    || normalizeEmail(nextEmployee.email) !== normalizeEmail(previousEmployee.email)
  ) {
    throw new Error("A registered employee's ID and email cannot be changed without preserving the account identity.");
  }
}

export function reconcileOrphanAccount(account, profile) {
  if (!account || !profile) throw new Error("Account and profile are required.");
  if (
    normalizeEmployeeId(profile.employeeId) !== normalizeEmployeeId(account.employeeId)
    || normalizeEmail(profile.email) !== normalizeEmail(account.email)
  ) {
    throw new Error("The profile employee ID and email must both match the existing account.");
  }
  const accounts = loadEmployeeAccounts();
  const matches = accounts.filter((item) =>
    getAccountId(item) === getAccountId(account)
    && normalizeEmployeeId(item.employeeId) === normalizeEmployeeId(account.employeeId)
    && normalizeEmail(item.email) === normalizeEmail(account.email),
  );
  if (
    matches.length !== 1
    || matches[0].active === false
    || !matches[0].passwordHash
    || !matches[0].passwordSalt
  ) {
    throw new Error("The selected account is inactive, incomplete, or ambiguous; review it before reconciliation.");
  }
  return {
    ...profile,
    employeeId: normalizeEmployeeId(profile.employeeId),
    email: normalizeEmail(profile.email),
    accountStatus: "registered",
    accountCreatedAt: matches[0].createdAt || null,
    accountId: getAccountId(matches[0]),
  };
}
