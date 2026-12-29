import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';
import PublicHeader from '../../components/layout/PublicHeader';
import FormField from '../../components/common/FormField';
import AlertBanner from '../../components/common/AlertBanner';
import { authApi } from '../../api/authApi';

export default function ForgotPasswordPage() {
  const [searchParams] = useSearchParams();
  const portal = searchParams.get('portal') === 'admin' ? 'admin' : 'student';
  const loginPath = portal === 'admin' ? '/admin/login' : '/login';

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSentMessage('');
    setLoading(true);

    try {
      const res = await authApi.requestPasswordReset(email, portal);
      setSentMessage(
        res?.message ||
          'If an account exists for that email address, a password reset link has been sent.'
      );
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.response?.data?.error?.message ||
          err?.message ||
          'Could not process password reset request.'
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
            <Mail className="h-5 w-5 text-gov-blue" />
            <h1 className="font-heading text-2xl font-bold">Forgot Password</h1>
          </div>

          <p className="mt-1 text-sm text-slate-600">
            Enter your registered {portal === 'admin' ? 'official' : 'student'} email and we&apos;ll
            send you a link to reset your password.
          </p>

          {error && (
            <AlertBanner variant="error" className="mt-4">
              {error}
            </AlertBanner>
          )}

          {sentMessage && (
            <AlertBanner variant="success" className="mt-4">
              {sentMessage}
            </AlertBanner>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <FormField
              label={portal === 'admin' ? 'Official Email' : 'Email Address'}
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-2.5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Sending Reset Link...' : 'Send Password Reset Link'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            <Link
              to={loginPath}
              className="inline-flex items-center gap-1 font-semibold text-gov-blue hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to {portal === 'admin' ? 'Official Login' : 'Student Login'}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}