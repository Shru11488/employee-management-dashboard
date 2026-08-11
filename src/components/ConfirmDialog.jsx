export function ConfirmDialog({ employee, onCancel, onConfirm }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm delete">
      <div className="confirm-box">
        <h2>Delete {employee.fullName}?</h2>
        <p>This removes the employee from the persisted dashboard data.</p>
        <div className="modal-actions">
          <button className="secondary-button" onClick={onCancel}>Cancel</button>
          <button className="danger-button" onClick={onConfirm}>Delete employee</button>
        </div>
      </div>
    </div>
  );
}
