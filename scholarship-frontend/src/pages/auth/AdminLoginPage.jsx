
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Eye, EyeOff } from 'lucide-react';

import PublicHeader from '../../components/layout/PublicHeader';
import FormField from '../../components/common/FormField';
import AlertBanner from '../../components/common/AlertBanner';

import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ROLES } from '../../utils/constants';

export default function AdminLoginPage() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));

    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setLoading(true);

    try {
      const user = await login({
        ...form,
        portal: 'admin',
      });

      if (user.role === ROLES.STUDENT) {
        setError(
          'Student accounts must sign in through the Student Login page.'
        );
        return;
      }

      addToast(`Signed in as ${user.full_name}`, 'success');
      navigate('/admin/dashboard');

    } catch (err) {
      const status = err.response?.status;

      if (status === 404 || status === 401) {
        setError('Invalid email or password. Please try again.');
      } else if (status === 400) {
        setError(
          err.response?.data?.detail ||
          'Invalid login details. Please check your information.'
        );
      } else {
        setError(
          err.response?.data?.detail ||
          err.message ||
          'Something went wrong. Please try again.'
        );
      }

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gov-surface flex flex-col">
      <PublicHeader />

      <main className="mx-auto w-full max-w-md flex-1 px-4 py-12">
        <div className="card p-6 sm:p-8">

          <div className="flex items-center gap-2.5 text-gov-navy">
            <ShieldCheck className="h-6 w-6 text-gov-teal" />

            <h1 className="font-heading text-2xl font-bold">
              Official &amp; Admin Login
            </h1>
          </div>

          <p className="mt-1 text-sm text-slate-600">
            Authorized access for Verification Officers, Scheme
            Administrators, Selection Committee, and Super Admins.
          </p>

          {error && (
            <AlertBanner variant="error" className="mt-4">
              {error}
            </AlertBanner>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">

            <FormField
              label="Official Email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
            />

            <div className="relative">
              <FormField
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={handleChange}
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-[38px] flex items-center justify-center text-slate-500 hover:text-gov-blue focus:outline-none"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
            <div className="flex justify-end">
              <Link
                to="/forgot-password?portal=student"
                className="text-xs font-semibold text-gov-blue hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-2.5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Authenticating...' : 'Sign In to Admin Console'}
            </button>

          </form>
          
          <p className="mt-5 text-center text-xs text-slate-500">
            Are you a student applicant?{' '}
            
            <Link
              to="/login"
              className="font-semibold text-gov-blue hover:underline"
            >
              Go to Student Login
            </Link>
          </p>

        </div>
      </main>
    </div>
  );
}
