import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SailLogo from './SailLogo';

const Layout = ({ children }) => {
  const { user, logout, role } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getSidebarLinks = () => {
    switch (role) {
      case 'Admin MTI':
      case 'Admin SDTD':
        return [
          { label: 'Dashboard',         path: '/dashboard' },
          { label: 'Colleges',          path: '/admin/colleges' },
          { label: 'Applications',      path: '/admin/applications' },
          { label: 'HRD Accounts',      path: '/admin/hrd-accounts' },
          { label: 'Interviews',        path: '/admin/interviews' },
          { label: 'Projects',          path: '/admin/projects' },
          { label: 'Assignments',       path: '/admin/assignments' },
          { label: 'Stipend Payments',  path: '/admin/payments' },
          { label: 'Certificates',      path: '/admin/certificates' },
          { label: 'All Users',         path: '/admin/users' },
          { label: 'Audit Logs',        path: '/admin/audit-logs' },
        ];
      case 'Super Admin':
        return [
          { label: 'Dashboard',         path: '/dashboard' },
          { label: 'User Management',   path: '/superadmin/manage' },
          { label: 'All Users',         path: '/admin/users' },
          { label: 'Audit Logs',        path: '/admin/audit-logs' },
        ];
      case 'College Placement Cell':
        return [
          { label: 'Dashboard',         path: '/dashboard' },
          { label: 'Upload Documents',  path: '/college/documents' },
          { label: 'Student List',      path: '/college/students' },
        ];
      case 'Student':
        return [
          { label: 'Dashboard',         path: '/dashboard' },
          { label: 'My Application',    path: '/student/apply' },
          { label: 'Bank Details',      path: '/student/bank' },
          { label: 'Daily Attendance',  path: '/student/attendance' },
          { label: 'Submit Reports',    path: '/student/reports' },
        ];
      case 'Plant/Unit HRD':
        return [
          { label: 'Dashboard',         path: '/dashboard' },
          { label: 'Approve Projects',  path: '/hrd/projects' },
          { label: 'Stipend Approvals', path: '/hrd/payments' },
        ];
      case 'Project Guide':
        return [
          { label: 'Dashboard',         path: '/dashboard' },
          { label: 'My Projects',       path: '/guide/projects' },
          { label: 'My Interns',        path: '/guide/interns' },
          { label: 'Review Reports',    path: '/guide/review' },
        ];
      case 'Selection Committee':
        return [
          { label: 'Dashboard',         path: '/dashboard' },
          { label: 'Interviews',        path: '/committee/interviews' },
        ];
      case 'Director Personnel':
        return [
          { label: 'Dashboard',         path: '/dashboard' },
          { label: 'Final Approvals',   path: '/director/projects' },
        ];
      case 'Project Evaluation Committee':
        return [
          { label: 'Dashboard',         path: '/dashboard' },
          { label: 'PEC Reviews',       path: '/pec/projects' },
        ];
      default:
        return [{ label: 'Dashboard', path: '/dashboard' }];
    }
  };

  const links = getSidebarLinks();
  const pageTitle = links.find(l => l.path === location.pathname)?.label || 'Portal';

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden">

      {/* ── Sidebar ─────────────────────────────────────────────── */}
      <aside className="w-64 bg-sail-dark text-white flex flex-col justify-between shadow-lg z-10 shrink-0">

        {/* Brand */}
        <div>
          <div className="p-4 bg-slate-900 border-b border-slate-800 flex items-center gap-2">
            <SailLogo size="sm" dark />
          </div>

          {/* Nav Links */}
          <nav className="p-3 space-y-0.5">
            {links.map(link => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`flex items-center px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-150
                    ${isActive
                      ? 'bg-sail-accent text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer — user info + logout */}
        <div className="p-4 border-t border-slate-800 bg-slate-900">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-8 w-8 rounded-full bg-sail-accent flex items-center justify-center text-white font-bold text-sm shrink-0">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-200 truncate">{user?.name}</p>
              <p className="text-[10px] text-slate-400 truncate">{role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full py-2 px-4 rounded-lg bg-slate-800 hover:bg-sail-accent text-slate-300 hover:text-white transition-all text-xs font-semibold cursor-pointer flex items-center justify-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2h5a2 2 0 012 2v1" />
            </svg>
            Logout
          </button>
        </div>
      </aside>

      {/* ── Main Area ────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Top Bar */}
        <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm shrink-0">
          <h2 className="text-lg font-bold text-slate-800">{pageTitle}</h2>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 bg-sail-light text-sail-navy text-[10px] font-bold rounded-full border border-blue-200 uppercase tracking-wide">
              {role}
            </span>
            <div className="h-8 w-8 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm border border-slate-300">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
