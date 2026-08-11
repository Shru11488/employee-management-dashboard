export function Field({ label, error, children }) {
  return (
    <label className="field">
      {label}
      {children}
      {error && <span className="form-error">{error}</span>}
    </label>
  );
}
