import { NAV_ITEMS } from "../constants/appConstants";

export function AppLayout({ activeView, children, canManage, session, theme, onAddEmployee, onLogout, onThemeToggle, onViewChange }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <span className="brand-mark">EM</span>
          <div>
            <strong>EmployeePro</strong>
            <small>HR workspace</small>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <button
              className={activeView === item.id ? "active" : ""}
              key={item.id}
              onClick={() => onViewChange(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div>
            <p className="eyebrow">Employee Management</p>
            <h1>Team operations dashboard</h1>
            <span>{session.name} - {session.role}</span>
          </div>
          <div className="topbar-actions">
            <button className="secondary-button" onClick={onThemeToggle}>
              {theme === "light" ? "Dark mode" : "Light mode"}
            </button>
            <button className="secondary-button" onClick={onLogout}>Logout</button>
            {canManage && <button className="primary-button" onClick={onAddEmployee}>Add employee</button>}
          </div>
        </header>

        {children}
      </div>
    </div>
  );
}
