import React from 'react';
import { Link } from 'react-router-dom';
import { Landmark, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/constants';

export default function PublicHeader() {
  const { user } = useAuth();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="bg-gov-navy px-4 py-1.5 text-xs text-slate-200">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <span>Ministry of Tribal Affairs (MoTA) · Government of India (Demonstration Portal)</span>
          <span className="hidden sm:inline">AI-Assisted · Human-Verified Scholarship Administration</span>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-gov-navy text-white">
            <Landmark className="h-5 w-5" />
          </div>
          <div>
            <p className="font-heading text-base font-bold leading-tight text-gov-navy">
              Tribal Scholarship &amp; Fellowship Portal
            </p>
            <p className="text-xs text-slate-500">NFST &amp; NOS Centralized Management System</p>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <Link
              to={user.role === ROLES.STUDENT ? '/student/dashboard' : '/admin/dashboard'}
              className="btn-primary"
            >
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn-secondary">
                Student Login
              </Link>
              <Link to="/register" className="btn-primary">
                Register
              </Link>
              <Link
                to="/admin/login"
                className="hidden items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-gov-navy md:inline-flex"
              >
                <ShieldCheck className="h-4 w-4" /> Official Portal
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
