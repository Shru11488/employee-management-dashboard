import { PageHeader } from "../components/PageHeader";

export function SettingsPage({ session, theme, onThemeToggle }) {
  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Frontend settings prepared for backend configuration, account preferences, and permissions."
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
            <div><span>Access</span><strong>{session.role === "Admin" ? "Full management" : "Read only"}</strong></div>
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

        <section className="panel">
          <div className="panel-heading">
            <h2>Backend roadmap</h2>
            <span>Next phase</span>
          </div>
          <div className="roadmap-list">
            <span>Connect Supabase or Firebase auth</span>
            <span>Replace localStorage with database APIs</span>
            <span>Add protected routes and audit logs</span>
            <span>Generate PDF payroll and leave reports</span>
          </div>
        </section>
      </div>
    </>
  );
}
