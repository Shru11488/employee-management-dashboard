import { useMemo, useState } from "react";
import { LEAVE_TYPES } from "../constants/appConstants";
import { LEAVE_STATUSES } from "../services/leaveStorage";
import { PageHeader } from "../components/PageHeader";
import { StatCard } from "../components/StatCard";

const EMPTY_REQUEST = { type: "", startDate: "", endDate: "", reason: "" };

function displayDate(value) {
  if (!value) return "Not provided";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

export function LeavePage({
  canManage,
  currentEmployee,
  employees = [],
  requests,
  onSubmit,
  onStatusChange,
}) {
  const [form, setForm] = useState(EMPTY_REQUEST);
  const [formError, setFormError] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [rejectionReasons, setRejectionReasons] = useState({});

  const filteredRequests = useMemo(() => requests.filter((request) =>
    (employeeFilter === "All" || request.employeeId === employeeFilter)
    && (typeFilter === "All" || request.type === typeFilter)
    && (statusFilter === "All" || request.status === statusFilter),
  ), [requests, employeeFilter, typeFilter, statusFilter]);

  function submit(event) {
    event.preventDefault();
    setFormError("");
    try {
      if (onSubmit(form) === false) return;
      setForm(EMPTY_REQUEST);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not submit leave request.");
    }
  }

  function decide(requestId, status) {
    setFormError("");
    try {
      onStatusChange(requestId, status, rejectionReasons[requestId] || "");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not update leave request.");
    }
  }

  const pendingCount = requests.filter((request) => request.status === "Pending").length;
  const approvedCount = requests.filter((request) => request.status === "Approved").length;
  const rejectedCount = requests.filter((request) => request.status === "Rejected").length;

  return (
    <>
      <PageHeader
        eyebrow={canManage ? "Approvals" : "Time away"}
        title={canManage ? "Leave management" : "Leave requests"}
        description={canManage
          ? "Review employee leave requests and record decisions."
          : "Submit a request and track its review status."}
      />

      {canManage && (
        <>
          <section className="stats-grid three">
            <StatCard label="Pending" value={pendingCount} detail="Awaiting review" />
            <StatCard label="Approved" value={approvedCount} detail="Approved requests" />
            <StatCard label="Rejected" value={rejectedCount} detail="Rejected requests" />
          </section>
          <p className="policy-note">Leave balance and annual quotas: <strong>Not configured</strong></p>
        </>
      )}

      {formError && <p className="form-error" role="alert">{formError}</p>}

      <section className="panel leave-panel">
        <div className="panel-heading">
          <h2>{canManage ? "All leave requests" : "My submitted requests"}</h2>
          <span>{filteredRequests.length} shown</span>
        </div>
        {canManage && (
          <div className="toolbar leave-filters">
            <label className="field">
              Employee
              <select value={employeeFilter} onChange={(event) => setEmployeeFilter(event.target.value)}>
                <option value="All">All employees</option>
                {employees.map((employee) => (
                  <option value={employee.employeeId} key={employee.id}>{employee.fullName} · {employee.employeeId}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Leave type
              <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                <option value="All">All types</option>
                {LEAVE_TYPES.map((type) => <option key={type}>{type}</option>)}
              </select>
            </label>
            <label className="field">
              Status
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="All">All statuses</option>
                {LEAVE_STATUSES.map((status) => <option key={status}>{status}</option>)}
              </select>
            </label>
          </div>
        )}
        {filteredRequests.length ? (
          <div className="request-list">
            {filteredRequests.map((request) => (
              <article className="request-card leave-request-card" key={request.id}>
                <div>
                  <strong>{request.fullName || "Employee"}</strong>
                  <span>{request.employeeId} · {request.type || "Leave"}</span>
                </div>
                <span className={`status-pill status-${String(request.status).toLowerCase()}`}>{request.status}</span>
                <small>
                  {displayDate(request.startDate)} to {displayDate(request.endDate)} · {
                    Number.isFinite(Number(request.days)) && Number(request.days) > 0
                      ? `${request.days} day${Number(request.days) === 1 ? "" : "s"}`
                      : "Duration not available"
                  }
                </small>
                {request.department && <small>{request.department}</small>}
                <p className="request-reason"><strong>Reason:</strong> {request.reason || "Not provided"}</p>
                {request.status === "Rejected" && request.rejectionReason && (
                  <p className="request-reason rejection-reason"><strong>Admin response:</strong> {request.rejectionReason}</p>
                )}
                {canManage && request.status === "Pending" && (
                  <div className="leave-review">
                    <label className="field">
                      Rejection reason <span className="muted">(optional)</span>
                      <textarea
                        rows="2"
                        value={rejectionReasons[request.id] || ""}
                        onChange={(event) => setRejectionReasons((previous) => ({
                          ...previous,
                          [request.id]: event.target.value,
                        }))}
                      />
                    </label>
                    <div className="row-actions">
                      <button className="primary-button" type="button" onClick={() => decide(request.id, "Approved")}>Approve</button>
                      <button className="icon-button danger" type="button" onClick={() => decide(request.id, "Rejected")}>Reject</button>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : <div className="empty-state">No leave requests match this view.</div>}
      </section>

      {!canManage && (
        <section className="panel leave-form-panel">
          <div className="panel-heading"><h2>Request leave</h2><span>Balance: Not configured</span></div>
          <form onSubmit={submit}>
            <div className="form-grid">
              <label className="field">
                Leave type
                <select required value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                  <option value="">Select type</option>
                  {LEAVE_TYPES.map((type) => <option key={type}>{type}</option>)}
                </select>
              </label>
              <label className="field">
                Start date
                <input required type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} />
              </label>
              <label className="field">
                End date
                <input required type="date" min={form.startDate || undefined} value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} />
              </label>
              <label className="field form-span">
                Reason
                <textarea required rows="3" maxLength="2000" value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} />
              </label>
            </div>
            <div className="modal-actions">
              <button className="primary-button" type="submit" disabled={!currentEmployee}>Submit request</button>
            </div>
          </form>
        </section>
      )}
    </>
  );
}
