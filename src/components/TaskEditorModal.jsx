import { useState } from "react";
import { TASK_PRIORITIES, TASK_STATUSES } from "../services/taskStorage";

function todayString() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

export function TaskEditorModal({ task, employees, onClose, onSave }) {
  const [values, setValues] = useState(() => ({
    title: task?.title || "",
    description: task?.description || "",
    instructions: task?.instructions || "",
    employeeId: task?.employeeId || "",
    priority: task?.priority || "Medium",
    startDate: task?.startDate || todayString(),
    dueDate: task?.dueDate || "",
    status: task?.status || "To Do",
  }));
  const [error, setError] = useState("");

  function update(field, value) {
    setValues((previous) => ({ ...previous, [field]: value }));
  }

  function submit(event) {
    event.preventDefault();
    setError("");
    try {
      onSave(values);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save task.");
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={task ? "Edit task" : "Create task"}>
      <section className="modal task-editor">
        <div className="modal-header">
          <div><p className="eyebrow">Task management</p><h2>{task ? "Edit task" : "Create task"}</h2></div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">Close</button>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <form onSubmit={submit}>
          <div className="form-grid">
            <label className="field form-span">
              Task title
              <input required maxLength="120" value={values.title} onChange={(event) => update("title", event.target.value)} />
            </label>
            <label className="field form-span">
              Description
              <textarea required rows="3" maxLength="5000" value={values.description} onChange={(event) => update("description", event.target.value)} />
            </label>
            <label className="field">
              Assigned employee
              <select required value={values.employeeId} onChange={(event) => update("employeeId", event.target.value)}>
                <option value="">Select employee</option>
                {employees.map((employee) => (
                  <option value={employee.employeeId} key={employee.id}>{employee.fullName} · {employee.employeeId}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Priority
              <select value={values.priority} onChange={(event) => update("priority", event.target.value)}>
                {TASK_PRIORITIES.map((priority) => <option key={priority}>{priority}</option>)}
              </select>
            </label>
            <label className="field">
              Start date
              <input required type="date" value={values.startDate} onChange={(event) => update("startDate", event.target.value)} />
            </label>
            <label className="field">
              Due date
              <input required type="date" min={values.startDate || undefined} value={values.dueDate} onChange={(event) => update("dueDate", event.target.value)} />
            </label>
            {task && (
              <label className="field">
                Status
                <select value={values.status} onChange={(event) => update("status", event.target.value)}>
                  {TASK_STATUSES.map((status) => <option key={status}>{status}</option>)}
                </select>
              </label>
            )}
            <label className="field form-span">
              Additional instructions <span className="muted">(optional)</span>
              <textarea rows="3" maxLength="5000" value={values.instructions} onChange={(event) => update("instructions", event.target.value)} />
            </label>
          </div>
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
            <button type="submit" className="primary-button">{task ? "Save changes" : "Create task"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
