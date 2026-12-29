import React, { useState } from 'react';
import {
  Shield,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authApi } from '../../api/authApi';
import FormField from '../../components/common/FormField';
import { validatePassword } from '../../utils/validators';

const extractErrorMessage = (err) => {
  const data = err?.response?.data;
  if (!data) return err?.message || 'Failed to update password.';
  if (typeof data === 'string') return data;

  const details = data?.error?.details;
  if (Array.isArray(details) && details.length) {
    return String(details[0]);
  }
  if (details && typeof details === 'object') {
    const firstDetail = Object.values(details).flat().find(Boolean);
    if (firstDetail) return String(firstDetail);
  }

  if (data?.error?.message) return String(data.error.message);
  if (data.detail) return String(data.detail);

  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    if (Array.isArray(val) && val.length) return String(val[0]);
    if (typeof val === 'string') return val;
  }
  return 'Failed to update password.';
};

export default function ProfileSettingsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [passwords, setPasswords] = useState({
    current: '',
    next: '',
    confirm: '',
  });

  const [showPassword, setShowPassword] = useState({
    current: false,
    next: false,
  });

  const [prefs, setPrefs] = useState({
    email_alerts: true,
    deficiency_sms: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const togglePassword = (field) => {
    setShowPassword((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const handlePasswordChange = (field, value) => {
    setPasswords((prev) => ({
      ...prev,
      [field]: value,
    }));
    setError('');
  };

  const passwordsMatch =
    passwords.confirm.length > 0 && passwords.next === passwords.confirm;

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!passwords.current) {
      return setError('Please enter your current password.');
    }

    const validationError = validatePassword(passwords.next);
    if (validationError) {
      return setError(validationError);
    }

    if (passwords.next !== passwords.confirm) {
      return setError('New passwords do not match.');
    }

    if (passwords.current === passwords.next) {
      return setError('New password must be different from current password.');
    }

    setSubmitting(true);
    try {
      await authApi.changePassword({
        current_password: passwords.current,
        new_password: passwords.next,
        confirm_password: passwords.confirm,
      });

      setPasswords({ current: '', next: '', confirm: '' });
      setShowPassword({ current: false, next: false });
      addToast('Password updated successfully.', 'success');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-gov-navy">
          Profile Settings
        </h1>
        <p className="text-sm text-slate-600">
          Manage account security, JWT session info, and notification channels.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* CHANGE PASSWORD */}
        <form onSubmit={handlePasswordSubmit} className="card p-6 space-y-5">
          <div className="flex items-center gap-2 text-gov-navy">
            <KeyRound className="h-5 w-5" />
            <h2 className="font-heading text-base font-bold">Change Password</h2>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-600">
              <XCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* CURRENT PASSWORD */}
          <div className="relative">
            <FormField
              label="Current Password"
              name="current"
              type={showPassword.current ? 'text' : 'password'}
              value={passwords.current}
              onChange={(e) => handlePasswordChange('current', e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => togglePassword('current')}
              className="absolute right-3 top-[38px] text-slate-500 hover:text-gov-navy transition-colors"
              aria-label={
                showPassword.current
                  ? 'Hide current password'
                  : 'Show current password'
              }
            >
              {showPassword.current ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          {/* NEW PASSWORD */}
          <div className="relative">
            <FormField
              label="New Password"
              name="next"
              type={showPassword.next ? 'text' : 'password'}
              value={passwords.next}
              onChange={(e) => handlePasswordChange('next', e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => togglePassword('next')}
              className="absolute right-3 top-[38px] text-slate-500 hover:text-gov-navy transition-colors"
              aria-label={
                showPassword.next ? 'Hide new password' : 'Show new password'
              }
            >
              {showPassword.next ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          {/* CONFIRM PASSWORD */}
          <div className="space-y-2">
            <FormField
              label="Confirm New Password"
              name="confirm"
              type="password"
              value={passwords.confirm}
              onChange={(e) => handlePasswordChange('confirm', e.target.value)}
              required
            />

            {passwords.confirm.length > 0 && (
              <div
                key={passwordsMatch ? 'match' : 'mismatch'}
                className={`flex items-center gap-2 text-xs font-medium rounded-md p-2 ${
                  passwordsMatch
                    ? 'bg-green-50 text-green-700'
                    : 'bg-red-50 text-red-600'
                }`}
              >
                {passwordsMatch ? (
                  <>
                    <CheckCircle2 size={16} />
                    <span>Passwords match successfully!</span>
                  </>
                ) : (
                  <>
                    <XCircle size={16} />
                    <span>Passwords do not match.</span>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={
              submitting ||
              !passwords.current ||
              !passwords.next ||
              !passwords.confirm ||
              !passwordsMatch
            }
            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
          >
            {submitting ? 'Updating...' : 'Update Password'}
          </button>
        </form>

        {/* NOTIFICATION SETTINGS */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-2 text-gov-teal">
            <Shield className="h-5 w-5" />
            <h2 className="font-heading text-base font-bold">
              Notification &amp; Account Info
            </h2>
          </div>

          <div className="text-sm text-slate-600 space-y-2">
            <p>
              <strong>Signed in as:</strong> {user?.full_name || 'User'}
            </p>
            <p>
              <strong>Email:</strong> {user?.email || 'Not available'}
            </p>
            <p>
              <strong>Session:</strong> JWT Bearer Authentication
            </p>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4 text-sm">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.email_alerts}
                onChange={(e) =>
                  setPrefs((prev) => ({
                    ...prev,
                    email_alerts: e.target.checked,
                  }))
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-gov-navy"
              />
              <span>
                Receive email updates for scrutiny &amp; selection milestones
              </span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.deficiency_sms}
                onChange={(e) =>
                  setPrefs((prev) => ({
                    ...prev,
                    deficiency_sms: e.target.checked,
                  }))
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-gov-navy"
              />
              <span>
                Receive urgent alerts when a document deficiency is raised
              </span>
            </label>
          </div>

          <button
            type="button"
            onClick={() =>
              addToast('Notification preferences saved.', 'success')
            }
            className="btn-secondary"
          >
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
}