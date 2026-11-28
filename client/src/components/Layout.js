import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Building2, CirclePlus, Clapperboard, ClipboardList, Compass, LogOut, Megaphone, Users, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV = {
  student: [
    ['/student', 'Discover', Compass],
    ['/student/applications', 'Applications', ClipboardList],
    ['/student/submissions', 'Submissions', Clapperboard],
    ['/student/wallet', 'Wallet', Wallet],
  ],
  college: [
    ['/college', 'Posts', Building2],
    ['/college/new', 'New post', CirclePlus],
    ['/college/leads', 'Leads', Users],
  ],
  brand: [
    ['/brand', 'Campaigns', Megaphone],
    ['/brand/new', 'New campaign', CirclePlus],
    ['/brand/applicants', 'Applicants', Users],
  ],
};

const Brand = () => <span className="brand">Campus<b>Cash</b></span>;

export default function Layout() {
  const { user, profile, logout } = useAuth();
  const { pathname } = useLocation();
  const name = profile?.college_name || profile?.company_name || user.name;

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar">
        <Brand />
        <p className="who"><strong>{name}</strong><span className="muted"> {user.role} account</span></p>
        <button type="button" className="btn btn-secondary" onClick={logout}>
          <LogOut size={18} aria-hidden="true" />Log out
        </button>
      </header>
      <div className="sidebar">
        <Brand />
        <nav aria-label="Main">
          {NAV[user.role].map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === `/${user.role}`}>
              <Icon size={22} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
      <main id="main" tabIndex={-1}><Outlet /></main>
    </div>
  );
}

export function AuthLayout({ title, children }) {
  useEffect(() => { document.title = `${title} | CampusCash`; }, [title]);
  return (
    <div className="auth">
      <div className="auth-intro">
        <Brand />
        <p className="tagline">Your Admission.<br />Your Benefit.</p>
        <p>Get Benefits • Earn • Grow</p>
      </div>
      <main className="auth-panel">
        <h1>{title}</h1>
        {children}
      </main>
    </div>
  );
}
