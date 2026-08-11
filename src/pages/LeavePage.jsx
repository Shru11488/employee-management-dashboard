import { useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { LEAVE_TYPES } from "../constants/appConstants";

function getLeaveDays(from, to) {
  const start = new Date(from);
  const end = new Date(to);
  const dayMs = 24 * 60 * 60 * 1000;
  return Math.max(1, Math.round((end - start) / dayMs) + 1);
}

export function LeavePage({ canManage, currentEmployee, requests, onStatusChange, onSubmitRequest, onToast }) {
  const [form, setForm] = useState({ type: LEAVE_TYPES[0], from: "", to: "", reason: "" });

  function submit(event) {
    event.preventDefault();
    if (!currentEmployee) {
      onToast("Employee profile is required to submit leave.");
      return;
    }

    if (!form.from || !form.to || new Date(form.to) < new Date(form.from)) {
      onToast("Choose a valid leave date range.");
      return;
    }

    onSubmitRequest({
      id: `${currentEmployee.id}-leave-${Date.now()}`,
      employeeId: currentEmployee.employeeId,
      fullName: currentEmployee.fullName,
      department: currentEmployee.department,
      type: form.type,
      from: form.from,
      to: form.to,
      days: getLeaveDays(form.from, form.to),
      reason: form.reason.trim() || "No reason provided",
      status: "Pending",
      submittedAt: new Date().toISOString(),
    });
    setForm({ type: LEAVE_TYPES[0], from: "", to: "", reason: "" });
  }

  return (
    <>
      <PageHeader
        eyebrow="Approvals"
        title="Leave management"
        description="Submit leave requests and review approval status before backend workflows are connected."
      />

      <div className={`split-layout ${canManage ? "single-column" : ""}`}>
        <section className="panel">
          <div className="panel-heading">
            <h2>Leave requests</h2>
            <span>{requests.length} requests</span>
          </div>
          <div className="request-list">
            {requests.map((request) => (
              <article className="request-card" key={request.id}>
                <div>
                  <strong>{request.fullName}</strong>
                  <span>{request.type} - {request.days} day{request.days > 1 ? "s" : ""}</span>
                </div>
                <span className={`status-pill status-${request.status.toLowerCase()}`}>{request.status}</span>
                <small>{request.from} to {request.to} · {request.department}</small>
                {request.reason && <small>Reason: {request.reason}</small>}
                {canManage && request.status === "Pending" && (
                  <div className="row-actions">
                    <button className="secondary-button" onClick={() => onStatusChange(request.id, "Approved")}>Approve</button>
                    <button className="icon-button danger" onClick={() => onStatusChange(request.id, "Rejected")}>Reject</button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        {!canManage && (
          <section className="panel">
            <div className="panel-heading">
              <h2>Request leave</h2>
              <span>{currentEmployee ? currentEmployee.employeeId : "Employee only"}</span>
            </div>
            <form className="form-grid single" onSubmit={submit}>
              <label className="field">Employee name<input value={currentEmployee?.fullName || ""} readOnly /></label>
              <label className="field">Leave type<select value={form.type} onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value }))}>{LEAVE_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
              <label className="field">From<input type="date" value={form.from} onChange={(event) => setForm((prev) => ({ ...prev, from: event.target.value }))} /></label>
              <label className="field">To<input type="date" value={form.to} onChange={(event) => setForm((prev) => ({ ...prev, to: event.target.value }))} /></label>
              <label className="field">Reason<input value={form.reason} onChange={(event) => setForm((prev) => ({ ...prev, reason: event.target.value }))} /></label>
              <button className="primary-button" type="submit">Submit request</button>
            </form>
          </section>
        )}
      </div>
    </>
  );
}
