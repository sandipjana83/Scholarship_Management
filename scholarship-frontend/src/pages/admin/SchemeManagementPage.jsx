import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Power } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { schemesApi } from '../../api/schemesApi';
import Modal from '../../components/common/Modal';
import FormField from '../../components/common/FormField';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AlertBanner from '../../components/common/AlertBanner';
import DemoConfigNotice from '../../components/common/DemoConfigNotice';
import EmptyState from '../../components/common/EmptyState';
import { formatDate } from '../../utils/formatters';

const INITIAL_FORM = {
  code: '',
  name: '',
  academic_year: '2026-27',
  deadline: '2027-03-31',
  total_slots: 100,
  description: '',
};

const extractApiError = (err) => {
  const data = err?.response?.data;
  if (!data) return err?.message || 'Request failed.';
  if (typeof data === 'string') return data;
  if (data.error?.message) return data.error.message;
  if (data.detail) return data.detail;
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    return Array.isArray(val) ? `${firstKey}: ${val[0]}` : `${firstKey}: ${val}`;
  }
  return 'Request failed.';
};

export default function SchemeManagementPage() {
  const { addToast } = useToast();
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await schemesApi.list();
      setSchemes(data);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      addToast('Scheme code and name are required.', 'error');
      return;
    }

    setSaving(true);
    try {
      await schemesApi.create({
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        academic_year: form.academic_year.trim(),
        deadline: form.deadline || null,
        total_slots: Number(form.total_slots) || 0,
        description: form.description.trim(),
        is_active: true,
        is_demo_config: true,
      });
      addToast(`Scheme ${form.code.trim().toUpperCase()} created successfully.`, 'success');
      setModalOpen(false);
      setForm(INITIAL_FORM);
      await load();
    } catch (err) {
      addToast(extractApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (scheme) => {
    setTogglingId(scheme.id);
    try {
      const updated = await schemesApi.toggleActive(scheme.id, scheme.is_active);
      setSchemes((prev) =>
        prev.map((s) => (s.id === scheme.id ? { ...s, is_active: updated.is_active ?? !scheme.is_active } : s))
      );
      addToast(
        `Scheme ${scheme.code} ${scheme.is_active ? 'deactivated' : 'activated'}.`,
        'success'
      );
    } catch (err) {
      addToast(extractApiError(err), 'error');
    } finally {
      setTogglingId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading schemes..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gov-navy">Scheme Management</h1>
          <p className="text-sm text-slate-600">
            Create and administer separate configurations for NFST, NOS, and new scholarship cycles.
          </p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> New Scheme
        </button>
      </div>

      <DemoConfigNotice />

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {schemes.length === 0 ? (
        <EmptyState
          title="No scholarship schemes configured"
          description="Click New Scheme to create your first configurable NFST or NOS scheme."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {schemes.map((s) => {
            const desc = s.description ?? s.summary ?? '';
            const deadline = s.deadline ?? s.application_deadline;
            const slots = s.total_slots ?? s.max_slots ?? '—';

            return (
              <div key={s.id} className="card p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded bg-gov-navy px-2.5 py-0.5 text-xs font-bold text-white">
                    {s.code}
                    {s.academic_year ? ` · ${s.academic_year}` : ''}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      s.is_active ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {s.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <h2 className="font-heading text-lg font-bold text-slate-900">{s.name}</h2>
                {desc && <p className="text-sm text-slate-600">{desc}</p>}
                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <span>
                    Deadline: <strong>{deadline ? formatDate(deadline) : 'Not set'}</strong> · Slots:{' '}
                    <strong>{slots}</strong>
                  </span>
                  <button
                    type="button"
                    disabled={togglingId === s.id}
                    onClick={() => handleToggle(s)}
                    className="btn-secondary px-2.5 py-1 text-xs disabled:opacity-60"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {togglingId === s.id
                      ? 'Updating...'
                      : s.is_active
                      ? 'Deactivate'
                      : 'Activate'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title="Create New Scholarship Scheme"
        footer={
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-scheme-form"
              disabled={saving}
              className="btn-primary disabled:opacity-60"
            >
              {saving ? 'Creating...' : 'Create Scheme'}
            </button>
          </>
        }
      >
        <form id="create-scheme-form" onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Scheme Code"
              name="code"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="e.g., NFST-2027"
              required
            />
            <FormField
              label="Academic Year"
              name="academic_year"
              value={form.academic_year}
              onChange={(e) => setForm({ ...form, academic_year: e.target.value })}
              required
            />
          </div>
          <FormField
            label="Full Scheme Title"
            name="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Application Deadline"
              name="deadline"
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              required
            />
            <FormField
              label="Indicative Slots"
              name="total_slots"
              type="number"
              value={form.total_slots}
              onChange={(e) => setForm({ ...form, total_slots: e.target.value })}
            />
          </div>
          <FormField
            label="Summary Description"
            name="description"
            type="textarea"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </form>
      </Modal>
    </div>
  );
}