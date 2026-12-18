export function ConfirmDialog({ employee, task, onCancel, onConfirm }) {
  const subject = task || employee;
  const isTask = Boolean(task);
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={`Confirm delete ${isTask ? "task" : "employee"}`}>
      <div className="confirm-box">
        <h2>Delete {isTask ? subject.title : subject.fullName}?</h2>
        <p>{isTask
          ? "This task and its discussion will be removed from the task list. A recoverable storage backup is retained."
          : "The profile will be removed. Any registered account and credentials will be retained as an orphan for recovery."}</p>
        <div className="modal-actions">
          <button className="secondary-button" onClick={onCancel}>Cancel</button>
          <button className="danger-button" onClick={onConfirm}>Delete {isTask ? "task" : "employee"}</button>
        </div>
      </div>
    </div>
  );
}
