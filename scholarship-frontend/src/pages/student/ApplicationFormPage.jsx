import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Save, AlertCircle } from 'lucide-react';

import { useToast } from '../../context/ToastContext';
import { schemesApi } from '../../api/schemesApi';
import { applicationsApi } from '../../api/applicationsApi';

import FormField from '../../components/common/FormField';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AlertBanner from '../../components/common/AlertBanner';

import { INDIAN_STATES } from '../../utils/constants';

const extractApiError = (error) => {
  const data = error?.response?.data;
  if (!data) return error?.message || 'Something went wrong. Please try again.';
  if (typeof data === 'string') return data;
  if (data.error?.message) return data.error.message;
  if (data.detail) return data.detail;
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    return Array.isArray(val) ? val[0] : String(val);
  }
  return 'Something went wrong. Please try again.';
};

export default function ApplicationFormPage() {
  const { schemeId } = useParams();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [schemes, setSchemes] = useState([]);
  const [selectedSchemeId, setSelectedSchemeId] = useState(schemeId || '');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [form, setForm] = useState({
    state: 'West Bengal',
    degree_level: 'PhD',
    institution: '',
    research_topic: '',
    supervisor_name: '',
    university_name: '',
    program_name: '',
    pg_percentage: '',
    annual_family_income: '',
    has_foreign_offer: 'true',
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchSchemes = async () => {
      try {
        setLoading(true);
        setLoadError('');

        const response = await schemesApi.list();
        const data = Array.isArray(response) ? response : response?.results || [];
        const active = data.filter((scheme) => scheme.is_active);

        if (!isMounted) return;
        setSchemes(active);

        if (schemeId) {
          const exists = active.some((s) => String(s.id) === String(schemeId));
          if (!exists) {
            setLoadError('The selected scholarship scheme is unavailable or inactive.');
          } else {
            setSelectedSchemeId(String(schemeId));
          }
        } else if (active.length > 0) {
          setSelectedSchemeId(String(active[0].id));
        }
      } catch (error) {
        console.error('Scheme loading error:', error);
        if (isMounted) setLoadError('Unable to load scholarship schemes. Please try again.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchSchemes();
    return () => {
      isMounted = false;
    };
  }, [schemeId]);

  const activeScheme = schemes.find((s) => String(s.id) === String(selectedSchemeId));
  // Matches both "NOS" and "NOS-DEMO"
  const isNOS = (activeScheme?.code || '').toUpperCase().startsWith('NOS');

  const handleSchemeChange = (newSchemeId) => {
    setSelectedSchemeId(newSchemeId);
    setErrors((prev) => ({ ...prev, scheme: '' }));
    const nextScheme = schemes.find((s) => String(s.id) === String(newSchemeId));
    const nextIsNOS = (nextScheme?.code || '').toUpperCase().startsWith('NOS');
    setForm((prev) => ({
      ...prev,
      degree_level: nextIsNOS ? 'Masters' : 'PhD',
    }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const next = {};

    if (!selectedSchemeId) {
      next.scheme = 'Please select a scholarship scheme.';
    }

    if (
      form.pg_percentage === '' ||
      Number(form.pg_percentage) < 0 ||
      Number(form.pg_percentage) > 100
    ) {
      next.pg_percentage = 'Enter a valid percentage between 0 and 100.';
    }

    if (
      form.annual_family_income === '' ||
      !Number.isFinite(Number(form.annual_family_income)) ||
      Number(form.annual_family_income) < 0
    ) {
      next.annual_family_income = 'Enter a valid annual family income.';
    }

    if (isNOS) {
      if (!form.university_name.trim()) {
        next.university_name = 'Foreign university name is required.';
      }
      if (!form.program_name.trim()) {
        next.program_name = 'Program title is required.';
      }
      if (form.has_foreign_offer !== 'true') {
        next.has_foreign_offer = 'An unconditional foreign admission offer is required.';
      }
    } else {
      if (!form.institution.trim()) {
        next.institution = 'Indian university/institution name is required.';
      }
      if (!form.research_topic.trim()) {
        next.research_topic = 'Proposed research topic is required.';
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (proceedToDocuments) => {
    if (submitting) return;

    if (!selectedSchemeId || !activeScheme) {
      setErrors({ scheme: 'Please select a valid scholarship scheme.' });
      return;
    }

    if (proceedToDocuments && !validate()) {
      addToast('Please correct the highlighted fields before continuing.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        scheme: selectedSchemeId,
        scheme_specific_data: {
          ...form,
          pg_percentage: form.pg_percentage === '' ? null : Number(form.pg_percentage),
          annual_family_income:
            form.annual_family_income === '' ? null : Number(form.annual_family_income),
          has_foreign_offer: form.has_foreign_offer === 'true',
        },
      };

      const created = await applicationsApi.saveDraft(payload);

      if (proceedToDocuments) {
        addToast(
          `Draft ${created.tracking_code} saved. Upload mandatory documents to complete submission.`,
          'success'
        );
        navigate(`/student/documents?app=${created.id}`);
      } else {
        addToast(`Draft ${created.tracking_code} saved successfully.`, 'success');
        navigate('/student/dashboard');
      }
    } catch (error) {
      console.error('Application error:', error);
      addToast(extractApiError(error), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading application form..." />;

  if (loadError) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-5">
        <div className="flex items-center gap-2 text-red-700">
          <AlertCircle className="h-5 w-5" />
          <p className="font-medium">{loadError}</p>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-3 text-sm font-semibold text-red-700 underline"
        >
          Reload Page
        </button>
      </div>
    );
  }

  if (schemes.length === 0) {
    return (
      <div className="card p-8 text-center">
        <h2 className="font-semibold text-slate-800">No active scholarship schemes available</h2>
        <p className="mt-2 text-sm text-slate-500">Please check again later.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-gov-navy">
          Scholarship Application Form
        </h1>
        <p className="text-sm text-slate-600">
          Step 1 of 2: Complete your scheme details, then upload mandatory supporting documents on the next screen.
        </p>
      </div>

      <AlertBanner variant="info" title="Two-Step Submission Process">
        Your application is saved as a draft first. After uploading all required certificates on the Document Upload page, click Submit Application to send it for verification.
      </AlertBanner>

      <div className="card space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Select Scholarship Scheme"
            name="scheme"
            type="select"
            value={selectedSchemeId}
            onChange={(e) => handleSchemeChange(e.target.value)}
            options={schemes.map((scheme) => ({
              value: String(scheme.id),
              label: `${scheme.code} — ${scheme.name}`,
            }))}
            error={errors.scheme}
            required
          />

          <FormField
            label="Domicile State / UT"
            name="state"
            type="select"
            value={form.state}
            onChange={handleChange}
            options={INDIAN_STATES}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Target Degree Level"
            name="degree_level"
            type="select"
            value={form.degree_level}
            onChange={handleChange}
            options={isNOS ? ['Masters', 'PhD', 'Post-Doctoral'] : ['MPhil', 'PhD']}
            required
          />

          <FormField
            label="Qualifying Degree Percentage (%)"
            name="pg_percentage"
            type="number"
            value={form.pg_percentage}
            onChange={handleChange}
            error={errors.pg_percentage}
            required
          />

          <FormField
            label="Annual Family Income (INR)"
            name="annual_family_income"
            type="number"
            value={form.annual_family_income}
            onChange={handleChange}
            error={errors.annual_family_income}
            required
          />

          {isNOS ? (
            <FormField
              label="Unconditional Foreign Admission Offer?"
              name="has_foreign_offer"
              type="select"
              value={form.has_foreign_offer}
              onChange={handleChange}
              options={[
                { value: 'true', label: 'Yes — Offer Letter Received' },
                { value: 'false', label: 'No — Pending Offer' },
              ]}
              error={errors.has_foreign_offer}
              required
            />
          ) : (
            <FormField
              label="Research Supervisor Name"
              name="supervisor_name"
              value={form.supervisor_name}
              onChange={handleChange}
              placeholder="Enter supervisor name"
            />
          )}
        </div>

        {isNOS ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Overseas University Name"
              name="university_name"
              value={form.university_name}
              onChange={handleChange}
              error={errors.university_name}
              required
            />
            <FormField
              label="Overseas Program / Course"
              name="program_name"
              value={form.program_name}
              onChange={handleChange}
              error={errors.program_name}
              required
            />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Indian University / Institution"
              name="institution"
              value={form.institution}
              onChange={handleChange}
              error={errors.institution}
              required
            />
            <FormField
              label="Proposed M.Phil. / Ph.D. Research Topic"
              name="research_topic"
              value={form.research_topic}
              onChange={handleChange}
              error={errors.research_topic}
              required
            />
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSave(false)}
            className="btn-secondary disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {submitting ? 'Saving...' : 'Save Draft'}
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSave(true)}
            className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Saving...' : 'Save & Continue to Documents'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}