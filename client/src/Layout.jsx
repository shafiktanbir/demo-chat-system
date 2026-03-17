import './Layout.css';

export function Layout({
  currentUser,
  users,
  currentUserId,
  setCurrentUserId,
  connected,
  children,
}) {
  return (
    <div className="layout">
      <header className="layout-header">
        <div className="layout-logo">emmai</div>
        <div className="layout-header-right">
          <span className="layout-status" title={connected ? 'Connected' : 'Disconnected'}>
            {connected ? '●' : '○'}
          </span>
          <div className="layout-user">
            <select
              value={currentUserId}
              onChange={(e) => setCurrentUserId(e.target.value)}
              aria-label="Current user"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.displayName} ({u.email})
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>
      <aside className="layout-sidebar">
        <nav className="layout-nav">
          <a href="#schedule" className="layout-nav-item">Schedule</a>
          <a href="#staff" className="layout-nav-item">Staff</a>
          <a href="#clients" className="layout-nav-item">Clients</a>
          <a href="#reports" className="layout-nav-item">Reports</a>
          <a href="#billing" className="layout-nav-item">Billing</a>
          <a href="#message" className="layout-nav-item layout-nav-item-active">Message</a>
          <a href="#settings" className="layout-nav-item layout-nav-item-settings">Settings</a>
        </nav>
      </aside>
      <main className="layout-main">
        {children}
      </main>
    </div>
  );
}
