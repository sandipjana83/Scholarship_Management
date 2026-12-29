import React, { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import PublicHeader from '../../components/layout/PublicHeader';
import FormField from '../../components/common/FormField';
import AlertBanner from '../../components/common/AlertBanner';
import { useToast } from '../../context/ToastContext';
import { authApi } from '../../api/authApi';

export default function ResetPasswordPage() {
  const { uid, token } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const portal = searchParams.get('portal') === 'admin' ? 'admin' : 'student';
  const loginPath = portal === 'admin' ? '/admin/login' : '/login';

  const [form, setForm] = useState({ new_password: '', confirm_password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.new_password.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (form.new_password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.confirmPasswordReset({
        uid,
        token,
        new_password: form.new_password,
        confirm_password: form.confirm_password,
      });
      addToast(res?.message || 'Password reset successful. Please sign in.', 'success');
      navigate(loginPath);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.response?.data?.error?.message ||
          err?.message ||
          'Reset link is invalid or expired.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gov-surface flex flex-col">
      <PublicHeader />

      <main className="mx-auto w-full max-w-md flex-1 px-4 py-12">
        <div className="card p-6 sm:p-8">
          <div className="flex items-center gap-2 text-gov-navy">
            <KeyRound className="h-5 w-5 text-gov-blue" />
            <h1 className="font-heading text-2xl font-bold">Set New Password</h1>
          </div>

          <p className="mt-1 text-sm text-slate-600">
            Choose a strong password (at least 8 characters).
          </p>

          {error && (
            <AlertBanner variant="error" className="mt-4">
              {error}
            </AlertBanner>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="relative">
              <FormField
                label="New Password"
                name="new_password"
                type={showPassword ? 'text' : 'password'}
                value={form.new_password}
                onChange={handleChange}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-[38px] text-slate-500 hover:text-gov-navy"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>

            <FormField
              label="Confirm New Password"
              name="confirm_password"
              type={showPassword ? 'text' : 'password'}
              value={form.confirm_password}
              onChange={handleChange}
              required
            />

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-2.5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Updating Password...' : 'Reset Password'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            <Link to={loginPath} className="font-semibold text-gov-blue hover:underline">
              Back to Login
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}