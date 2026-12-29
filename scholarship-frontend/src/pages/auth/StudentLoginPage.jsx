
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';

import PublicHeader from '../../components/layout/PublicHeader';
import FormField from '../../components/common/FormField';
import AlertBanner from '../../components/common/AlertBanner';

import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ROLES } from '../../utils/constants';

export default function StudentLoginPage() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const fillDemo = () => {
    setForm({
      email: 'ananya.munda@student.edu.in',
      password: 'Demo@1234',
    });

    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setLoading(true);

    try {
      const user = await login({
        ...form,
        portal: 'student',
      });

      if (user.role !== ROLES.STUDENT) {
        setError(
          'This account belongs to an official role. Please sign in via the Official / Admin Login.'
        );
        return;
      }

      addToast(`Welcome back, ${user.full_name}`, 'success');

      navigate('/student/dashboard');
    } catch (err) {
  if (err.response?.status === 401 || err.status === 401) {
    setError('Invalid credentials. Please check your email and password.');
  } else {
    setError(
      err.response?.data?.detail ||
      err.message ||
      'Login failed. Please try again.'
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

          <h1 className="font-heading text-2xl font-bold text-gov-navy">
            Student Login
          </h1>

          <p className="mt-1 text-sm text-slate-600">
            Access your applications, documents, and scholarship tracking.
          </p>

          {error && (
            <AlertBanner variant="error" className="mt-4">
              {error}
            </AlertBanner>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">

            {/* Email Field */}
            <FormField
              label="Email Address"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
            />

            {/* Password Field */}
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
                className="absolute right-3 top-[38px] flex items-center justify-center text-slate-500 hover:text-gov-navy transition-colors"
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
            
            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-2.5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>

          </form>

          {/* Demo Credentials */}
          {/*
          <div className="mt-5 rounded-md border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">

            <p className="font-semibold text-slate-800">
              Demo Student Account
            </p>

            <p className="mt-1">
              Email: <code>ananya.munda@student.edu.in</code>
              <br />
              Password: <code>Demo@1234</code>
            </p>

            <button
              type="button"
              onClick={fillDemo}
              className="mt-2 font-semibold text-gov-blue hover:underline"
            >
              Auto-fill Demo Credentials
            </button>

          </div>
*/}
          {/* Registration Link */}
          <p className="mt-5 text-center text-sm text-slate-600">

            New applicant?{' '}

            <Link
              to="/register"
              className="font-semibold text-gov-blue hover:underline"
            >
              Register here
            </Link>

          </p>

        </div>

      </main>

    </div>
  );
}
