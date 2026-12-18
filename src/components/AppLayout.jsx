import { EMPLOYEE_NAV_ITEMS, NAV_ITEMS } from "../constants/appConstants";
import { useState } from "react";

export function AppLayout({ activeView, children, canManage, session, theme, onAddEmployee, onLogout, onThemeToggle, onViewChange }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const navigation = canManage ? NAV_ITEMS : EMPLOYEE_NAV_ITEMS;
  const activeItem = navigation.find((item) => item.id === activeView);

  return (
    <div className={`app-shell${collapsed ? " sidebar-collapsed" : ""}`}>
      <aside className={`sidebar${mobileNavOpen ? " mobile-open" : ""}`}>
        <div className="brand-block">
          <span className="brand-mark">EM</span>
          <div>
            <strong>EmployeePro</strong>
            <small>{canManage ? "HR workspace" : "Employee self-service"}</small>
          </div>
          <button
            className="sidebar-toggle"
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? ">" : "<"}
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              className={activeView === item.id ? "active" : ""}
              key={item.id}
              onClick={() => {
                onViewChange(item.id);
                setMobileNavOpen(false);
              }}
              title={collapsed ? item.label : undefined}
            >
              <span className="nav-dot" aria-hidden="true"></span>
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-title">
            <button
              className="mobile-menu-button"
              type="button"
              onClick={() => setMobileNavOpen((open) => !open)}
              aria-label="Toggle navigation"
              aria-expanded={mobileNavOpen}
            >
              Menu
            </button>
            <div>
              <p className="eyebrow">Employee Management / {activeItem?.label || "Dashboard"}</p>
              <h1>{activeItem?.label || "Dashboard"}</h1>
            </div>
            <div className="topbar-profile">
              <span className="avatar">{session.name?.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>
              <div><strong>{session.name}</strong><small>{session.role}</small></div>
            </div>
          </div>
          <div className="topbar-actions">
            <button className="secondary-button" onClick={onThemeToggle}>
              {theme === "light" ? "Dark mode" : "Light mode"}
            </button>
            <button className="secondary-button" onClick={onLogout}>Logout</button>
            {canManage && onAddEmployee && <button className="primary-button" onClick={onAddEmployee}>Add employee</button>}
          </div>
        </header>

        {children}
      </div>
    </div>
  );
}
