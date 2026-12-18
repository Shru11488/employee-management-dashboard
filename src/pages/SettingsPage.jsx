import { PageHeader } from "../components/PageHeader";

import { useRef, useState } from "react";
import { validateDataImport } from "../services/dataRecovery";
import { getVerifiedEmployeeAccount } from "../services/employeeAccountStorage";

export function SettingsPage({
  session,
  theme,
  onThemeToggle,
  employees = [],
  accounts = [],
  onCreateRecovery,
  onExportData,
  onRestoreData,
}) {
  const inputRef = useRef(null);
  const [importPreview, setImportPreview] = useState(null);
  const [importPayload, setImportPayload] = useState(null);
  const [importError, setImportError] = useState("");

  const linkedAccounts = accounts.filter((account) =>
    employees.some((employee) => {
      const linked = getVerifiedEmployeeAccount(employee, accounts);
      return linked && (linked.accountId || linked.id) === (account.accountId || account.id);
    }),
  );
  const orphanAccounts = accounts.filter((account) =>
    !employees.some((employee) =>
      String(employee.employeeId).trim().toUpperCase() === String(account.employeeId).trim().toUpperCase()
      && String(employee.email).trim().toLowerCase() === String(account.email).trim().toLowerCase(),
    ),
  );
  const unregisteredEmployees = employees.filter((employee) =>
    employee.accountStatus !== "registered"
    || !accounts.some((account) => (account.accountId || account.id) === employee.accountId),
  );
  const conflictingAccounts = accounts.filter((account) => {
    const sameIdentity = employees.filter((employee) =>
      String(employee.employeeId).trim().toUpperCase() === String(account.employeeId).trim().toUpperCase()
      && String(employee.email).trim().toLowerCase() === String(account.email).trim().toLowerCase(),
    );
    return (sameIdentity.length > 0
      && (sameIdentity.length > 1 || (
        account.active !== false
        && (!account.passwordHash || !account.passwordSalt)
      )))
      || employees.some((employee) =>
      (String(employee.employeeId).trim().toUpperCase() === String(account.employeeId).trim().toUpperCase()
        || String(employee.email).trim().toLowerCase() === String(account.email).trim().toLowerCase())
      && !(String(employee.employeeId).trim().toUpperCase() === String(account.employeeId).trim().toUpperCase()
        && String(employee.email).trim().toLowerCase() === String(account.email).trim().toLowerCase()),
    );
  });

  function readImport(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setImportError("");
    setImportPreview(null);
    setImportPayload(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const payload = JSON.parse(String(reader.result));
        const validation = validateDataImport(payload);
        setImportPreview(validation);
        if (validation.valid) setImportPayload(payload);
        else setImportError(validation.errors.join(" "));
      } catch {
        setImportError("The selected file is not valid JSON.");
      }
    };
    reader.readAsText(file);
  }

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Manage the actual account and browser preferences available in this demo."
      />

      <div className="settings-grid">
        <section className="panel">
          <div className="panel-heading">
            <h2>Account</h2>
            <span>{session.role}</span>
          </div>
          <div className="detail-list">
            <div><span>Name</span><strong>{session.name}</strong></div>
            <div><span>Email</span><strong>{session.email}</strong></div>
            <div><span>Access</span><strong>{session.role === "Admin" ? "Full management" : "Employee self-service"}</strong></div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h2>Preferences</h2>
            <span>Local</span>
          </div>
          <div className="settings-row">
            <div>
              <strong>Theme</strong>
              <small>Stored in browser until backend user preferences are connected.</small>
            </div>
            <button className="secondary-button" onClick={onThemeToggle}>{theme === "light" ? "Use dark" : "Use light"}</button>
          </div>
        </section>

        {session.role === "Admin" && (
          <>
            <section className="panel">
              <div className="panel-heading">
                <h2>Data origin</h2>
                <span>Browser only</span>
              </div>
              <p>Data belongs to this browser profile and website origin. It is not shared with localhost, Vercel, other devices, or another browser profile.</p>
              <div className="settings-row">
                <button className="secondary-button" type="button" onClick={onExportData}>Export JSON backup</button>
                <button className="secondary-button" type="button" onClick={() => inputRef.current?.click()}>Choose import file</button>
                <input ref={inputRef} hidden type="file" accept="application/json" onChange={readImport} />
              </div>
              {importError && <p className="form-error" role="alert">{importError}</p>}
              {importPreview?.valid && (
                <div className="detail-list">
                  <div><span>Employees</span><strong>{importPreview.preview.employeeCount}</strong></div>
                  <div><span>Accounts</span><strong>{importPreview.preview.accountCount}</strong></div>
                  <p>Import adds new records only. Existing employee and account records are never replaced or removed.</p>
                  <button className="primary-button" type="button" onClick={() => onRestoreData(importPayload)}>Merge validated data</button>
                </div>
              )}
              <small>The export includes salted password hashes for restoration; keep it private. No plaintext passwords are exported.</small>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <h2>Account recovery</h2>
                <span>{accounts.length} accounts</span>
              </div>
              <div className="detail-list">
                <div><span>Linked accounts</span><strong>{linkedAccounts.length}</strong></div>
                <div><span>Employees without registration</span><strong>{unregisteredEmployees.length}</strong></div>
                <div><span>Orphaned accounts</span><strong>{orphanAccounts.length}</strong></div>
                <div><span>Identity conflicts</span><strong>{conflictingAccounts.length}</strong></div>
              </div>
              {orphanAccounts.map((account) => (
                <div className="settings-row" key={account.accountId}>
                  <div>
                    <strong>{account.email}</strong>
                    <small>Employee ID: {account.employeeId || "Missing"} - account {account.accountId}</small>
                  </div>
                  {account.employeeId && account.email && account.passwordHash && account.passwordSalt
                    ? <button className="secondary-button" type="button" onClick={() => onCreateRecovery(account)}>Create and link exact profile</button>
                    : <small>Identity or credential data is incomplete; the account is preserved and cannot be linked automatically.</small>}
                </div>
              ))}
              {!orphanAccounts.length && <small>No orphaned accounts detected.</small>}
            </section>
          </>
        )}
      </div>
    </>
  );
}
