import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  Award,
  FilePlus2,
  Upload,
  SearchCheck,
  AlertTriangle,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  Landmark,
  Files,
  SlidersHorizontal,
  FileSearch,
  ScanText,
  ClipboardCheck,
  Trophy,
  GraduationCap,
  BarChart3,
  Shield,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLES, ROLE_LABELS } from '../../utils/constants';

const STUDENT_NAV = [
  { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/student/profile', label: 'Student Profile', icon: User },
  { to: '/student/schemes', label: 'Scholarship Schemes', icon: Award },
  { to: '/student/apply', label: 'Apply Online', icon: FilePlus2 },
  { to: '/student/documents', label: 'Document Upload', icon: Upload },
  { to: '/student/tracking', label: 'Application Tracking', icon: SearchCheck },
  { to: '/student/deficiencies', label: 'Deficiency Response', icon: AlertTriangle },
  { to: '/student/notifications', label: 'Notifications', icon: Bell },
  { to: '/student/settings', label: 'Profile Settings', icon: Settings },
];

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard, roles: [ROLES.VERIFICATION_OFFICER, ROLES.SCHEME_ADMIN, ROLES.SELECTION_COMMITTEE, ROLES.SUPER_ADMIN] },
  { to: '/admin/applications', label: 'Applications', icon: Files, roles: [ROLES.VERIFICATION_OFFICER, ROLES.SCHEME_ADMIN, ROLES.SELECTION_COMMITTEE, ROLES.SUPER_ADMIN] },
  { to: '/admin/schemes', label: 'Scheme Management', icon: Award, roles: [ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN] },
  { to: '/admin/eligibility-rules', label: 'Eligibility Rules', icon: SlidersHorizontal, roles: [ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN] },
  { to: '/admin/document-verification', label: 'Document Verification', icon: FileSearch, roles: [ROLES.VERIFICATION_OFFICER, ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN] },
  { to: '/admin/ocr-results', label: 'OCR Results Viewer', icon: ScanText, roles: [ROLES.VERIFICATION_OFFICER, ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN] },
  { to: '/admin/eligibility-review', label: 'Eligibility Review', icon: ClipboardCheck, roles: [ROLES.VERIFICATION_OFFICER, ROLES.SCHEME_ADMIN, ROLES.SELECTION_COMMITTEE, ROLES.SUPER_ADMIN] },
  { to: '/admin/deficiencies', label: 'Deficiency Management', icon: AlertTriangle, roles: [ROLES.VERIFICATION_OFFICER, ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN] },
  { to: '/admin/selection', label: 'Selection Management', icon: Trophy, roles: [ROLES.SELECTION_COMMITTEE, ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN] },
  { to: '/admin/fellowships', label: 'Fellowship Management', icon: GraduationCap, roles: [ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN] },
  { to: '/admin/analytics', label: 'Analytics & Reports', icon: BarChart3, roles: [ROLES.SCHEME_ADMIN, ROLES.SELECTION_COMMITTEE, ROLES.SUPER_ADMIN] },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: Shield, roles: [ROLES.SCHEME_ADMIN, ROLES.SUPER_ADMIN] },
];

export default function PortalLayout({ mode = 'student' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems =
    mode === 'student'
      ? STUDENT_NAV
      : ADMIN_NAV.filter((item) => !item.roles || item.roles.includes(user?.role));

  const handleLogout = async () => {
    await logout();
    navigate(mode === 'student' ? '/login' : '/admin/login');
  };

  return (
    <div className="min-h-screen bg-gov-surface flex flex-col">
      {/* Top Official Strip */}
      <div className="bg-gov-navyDark px-4 py-1 text-[11px] text-slate-300 flex items-center justify-between">
        <span>Ministry of Tribal Affairs (MoTA) · Digital Scholarship Administration</span>
        <span className="hidden sm:inline">Role: {ROLE_LABELS[user?.role] || user?.role}</span>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Toggle navigation"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-gov-navy text-white">
              <Landmark className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <p className="font-heading text-sm font-bold text-gov-navy">
                MoTA {mode === 'student' ? 'Student Portal' : 'Administration Console'}
              </p>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                AI-Assisted Tribal Scholarship &amp; Fellowship Management
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-semibold text-slate-900">{user?.full_name}</p>
            <p className="text-[11px] text-slate-500">{user?.email}</p>
          </div>
          <button type="button" onClick={handleLogout} className="btn-secondary px-3 py-1.5 text-xs">
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-20 w-64 transform border-r border-slate-200 bg-white pt-16 transition-transform lg:static lg:translate-x-0 lg:pt-4 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <nav className="space-y-1 px-3 pb-6" aria-label="Sidebar Navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-gov-navy text-white'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-gov-navy'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
