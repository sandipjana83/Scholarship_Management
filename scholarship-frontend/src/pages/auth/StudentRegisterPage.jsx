import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PublicHeader from '../../components/layout/PublicHeader';
import FormField from '../../components/common/FormField';
import AlertBanner from '../../components/common/AlertBanner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { INDIAN_STATES } from '../../utils/constants';
import { isValidEmail, isValidPhone, validatePassword } from '../../utils/validators';

export default function StudentRegisterPage() {
  const { registerStudent } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    dob: '',
    gender: '',
    tribe_name: '',
    state: '',
    password: '',
    confirm_password: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.full_name.trim()) next.full_name = 'Full name is required.';
    if (!isValidEmail(form.email)) next.email = 'Enter a valid email address.';
    if (!isValidPhone(form.phone)) next.phone = 'Enter a valid 10-digit Indian mobile number.';
    if (!form.state) next.state = 'Select your home state.';
    if (!form.tribe_name.trim()) next.tribe_name = 'Enter your Scheduled Tribe community name.';
    const pwdErr = validatePassword(form.password);
    if (pwdErr) next.password = pwdErr;
    if (form.password !== form.confirm_password) next.confirm_password = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      await registerStudent(form);
      addToast('Registration successful. Complete your profile to apply.', 'success');
      navigate('/student/dashboard');
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gov-surface flex flex-col">
      <PublicHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
        <div className="card p-6 sm:p-8">
          <h1 className="font-heading text-2xl font-bold text-gov-navy">Student Registration</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create your applicant account to apply for NFST, NOS, and other MoTA scholarship schemes.
          </p>

          {apiError && <AlertBanner variant="error" className="mt-4">{apiError}</AlertBanner>}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Full Name (as per All Certificate)" name="full_name" value={form.full_name} onChange={handleChange} error={errors.full_name} required />
              <FormField label="Email Address" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} required />
              <FormField label="Mobile Number" name="phone" value={form.phone} onChange={handleChange} error={errors.phone} placeholder="10-digit mobile" required />
              <FormField label="Date of Birth" name="dob" type="date" value={form.dob} onChange={handleChange} />
              <FormField label="Gender" name="gender" type="select" value={form.gender} onChange={handleChange} options={['Female', 'Male', 'Other']} />
              <FormField label="Scheduled Tribe (ST) Community" name="tribe_name" value={form.tribe_name} onChange={handleChange} error={errors.tribe_name} placeholder="e.g., Munda, Gond, Santal" required />
            </div>

            <FormField label="Home State / UT" name="state" type="select" value={form.state} onChange={handleChange} error={errors.state} options={INDIAN_STATES} required />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Password" name="password" type="password" value={form.password} onChange={handleChange} error={errors.password} helpText="Min 8 chars, 1 uppercase, 1 number" required />
              <FormField label="Confirm Password" name="confirm_password" type="password" value={form.confirm_password} onChange={handleChange} error={errors.confirm_password} required />
            </div>

            <div className="pt-2">
              <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
                {submitting ? 'Creating Account...' : 'Create Student Account'}
              </button>
            </div>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-gov-blue hover:underline">
              Sign in to Student Portal
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
