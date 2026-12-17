import { Calendar, GraduationCap, ShieldCheck, BarChart3, UserCheck, LogOut } from 'lucide-react';

export function Navbar({ activeTab, onTabChange, currentUser, onLogout }) {
  const isStudent = currentUser?.role === 'student';
  const isAdmin = currentUser?.role === 'admin';

  // Students cannot access Admin Portal or Reports; guests can see Admin Portal to reach Admin Login
  const visibleTabs = [
    { id: 'events', label: 'Events', icon: Calendar },
    ...(!isAdmin ? [{ id: 'student', label: 'Student Portal', icon: GraduationCap }] : []),
    ...(!isStudent ? [{ id: 'admin', label: 'Admin Portal', icon: ShieldCheck }] : []),
    ...(isAdmin ? [{ id: 'reports', label: 'Reports', icon: BarChart3 }] : []),
  ];

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <GraduationCap size={20} />
          </div>
          <div>
            <p className="brand-title">CampusPulse</p>
            <p className="brand-subtitle">College Event Registration System</p>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Main navigation">
          {visibleTabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-tab ${activeTab === id ? 'active' : ''}`}
              onClick={() => onTabChange(id)}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div className="student-pill" title="Active authenticated session">
            {isAdmin ? <ShieldCheck size={15} /> : <UserCheck size={15} />}
            {isStudent ? (
              <span>
                <strong>{currentUser.userId}</strong> {currentUser.firstName} ({currentUser.department})
              </span>
            ) : isAdmin ? (
              <span>
                <strong>{currentUser.userId}</strong> Admin
              </span>
            ) : (
              <span>Not signed in</span>
            )}
          </div>

          {currentUser && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onLogout}>
              <LogOut size={14} />
              Sign Out
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
