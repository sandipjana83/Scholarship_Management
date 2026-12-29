import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { studentApi } from '../../api/studentApi';
import FormField from '../../components/common/FormField';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AlertBanner from '../../components/common/AlertBanner';
import { INDIAN_STATES } from '../../utils/constants';

export default function StudentProfilePage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [profile, setProfile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    studentApi
      .getProfile()
      .then((data) => {
        setProfile({
          ...data,
          date_of_birth: data.date_of_birth ?? '',
          gender: data.gender ?? '',
          tribe_name: data.tribe_name ?? '',
          domicile_state: data.domicile_state ?? '',
          district: data.district ?? '',
          address: data.address ?? '',
          highest_qualification: data.highest_qualification ?? '',
          qualifying_percentage: data.qualifying_percentage ?? '',
          university_name: data.university_name ?? '',
          annual_family_income_inr: data.annual_family_income_inr ?? '',
          ifsc_code: data.ifsc_code ?? '',
          bank_account_last4: data.bank_account_last4 ?? '',
        });
      })
      .catch((e) => setError(e.message));
  }, [user?.id]);

  const handleChange = (e) =>
    setProfile((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        date_of_birth: profile.date_of_birth || null,
        gender: profile.gender,
        tribe_name: profile.tribe_name,
        domicile_state: profile.domicile_state,
        district: profile.district,
        address: profile.address,
        highest_qualification: profile.highest_qualification,
        qualifying_percentage:
          profile.qualifying_percentage === '' ? null : Number(profile.qualifying_percentage),
        university_name: profile.university_name,
        annual_family_income_inr:
          profile.annual_family_income_inr === '' ? null : Number(profile.annual_family_income_inr),
        ifsc_code: profile.ifsc_code,
        bank_account_last4: (profile.bank_account_last4 || '').slice(-4),
      };

      const updated = await studentApi.updateProfile(payload);
      setProfile((prev) => ({ ...prev, ...updated }));
      addToast('Student profile saved successfully.', 'success');
    } catch (err) {
      setError(err.response?.data ? JSON.stringify(err.response.data) : err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!profile) return <LoadingSpinner label="Loading profile..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-gov-navy">Student Profile</h1>
        <p className="text-sm text-slate-600">
          Maintain accurate personal, community, academic, and bank details used across applications.
        </p>
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="card p-6">
          <h2 className="font-heading text-base font-bold text-slate-900">
            Personal &amp; Community Details
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField label="Full Name" name="full_name" value={profile.full_name || ''} disabled />
            <FormField label="Email" name="email" value={profile.email || ''} disabled />
            <FormField label="Date of Birth" name="date_of_birth" type="date" value={profile.date_of_birth} onChange={handleChange} />
            <FormField label="Gender" name="gender" type="select" value={profile.gender} onChange={handleChange} options={['Female', 'Male', 'Other']} />
            <FormField label="Scheduled Tribe (ST) Name" name="tribe_name" value={profile.tribe_name} onChange={handleChange} required />
            <FormField label="State / UT" name="domicile_state" type="select" value={profile.domicile_state} onChange={handleChange} options={INDIAN_STATES} />
            <FormField label="District" name="district" value={profile.district} onChange={handleChange} />
            <FormField label="Address" name="address" value={profile.address} onChange={handleChange} />
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-heading text-base font-bold text-slate-900">
            Academic &amp; Financial Details
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField label="Highest Completed Degree" name="highest_qualification" value={profile.highest_qualification} onChange={handleChange} />
            <FormField label="PG / Qualifying Percentage (%)" name="qualifying_percentage" type="number" value={profile.qualifying_percentage} onChange={handleChange} />
            <FormField label="Current / Last Institution" name="university_name" value={profile.university_name} onChange={handleChange} />
            <FormField label="Annual Family Income (INR)" name="annual_family_income_inr" type="number" value={profile.annual_family_income_inr} onChange={handleChange} />
            <FormField label="IFSC Code" name="ifsc_code" value={profile.ifsc_code} onChange={handleChange} />
            <FormField
              label="Bank Account (Last 4 Digits)"
              name="bank_account_last4"
              value={profile.bank_account_last4}
              onChange={handleChange}
              helpText={profile.bank_account_last4 ? `Masked preview: XXXX-XXXX-${profile.bank_account_last4.slice(-4)}` : 'Enter last 4 digits only'}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}