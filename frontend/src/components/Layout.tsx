import { Building2, Check, Handshake, Kanban, LayoutDashboard, Users } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/organizations', label: 'Organizations', icon: Building2 },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/deals', label: 'Deals', icon: Handshake },
  { to: '/pipeline', label: 'Pipeline', icon: Kanban },
];

export function Sidebar() {
  return (
    <div className="sidebar-wrap">
      <nav className="sidebar" aria-label="Sections">
        <Link to="/" className="brandmark">
          <span className="mark">
            <Check strokeWidth={2.25} aria-hidden />
          </span>
          Accountable
        </Link>
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className="navlink">
            <Icon strokeWidth={1.75} aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export function Layout() {
  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <div className="content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
