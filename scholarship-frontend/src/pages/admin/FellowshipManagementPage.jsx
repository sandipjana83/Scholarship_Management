import React, { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { fellowshipApi } from '../../api/fellowshipApi';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AlertBanner from '../../components/common/AlertBanner';
import Modal from '../../components/common/Modal';
import FormField from '../../components/common/FormField';
import { formatCurrencyINR, formatDate } from '../../utils/formatters';

const INITIAL_FORM = { quarter: 'Q1 2027', amount: '111000', reference: '' };

export default function FellowshipManagementPage() {
  const { addToast } = useToast();
  const [fellowships, setFellowships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeFelId, setActiveFelId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fellowshipApi.list();
      setFellowships(Array.isArray(data) ? data : []);
    } catch (err) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.detail ||
        err?.message ||
        'Failed to load fellowship records.';
      setError(msg);
      setFellowships([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const logDisbursement = async (e) => {
    e.preventDefault();
    if (!form.reference.trim()) {
      addToast('Enter a DBT reference number.', 'error');
      return;
    }
    if (!Number(form.amount) || Number(form.amount) <= 0) {
      addToast('Enter a valid positive amount.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await fellowshipApi.addDisbursement(activeFelId, form);
      addToast('Fellowship stipend disbursement logged.', 'success');
      setActiveFelId('');
      setForm(INITIAL_FORM);
      await load();
    } catch (err) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.detail ||
        (typeof err?.response?.data === 'object' ? JSON.stringify(err.response.data) : null) ||
        err?.message ||
        'Failed to log disbursement.';
      addToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading fellowship records..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gov-navy">Fellowship Management</h1>
          <p className="text-sm text-slate-600">
            Monitor post-selection research progress reports and log DBT stipend disbursements.
          </p>
        </div>

        <button type="button" onClick={load} className="btn-secondary text-xs">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {error && <AlertBanner type="error" message={error} />}

      {!error && fellowships.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-sm font-medium text-slate-700">No active fellowship records found.</p>
          <p className="mt-1 text-xs text-slate-500">
            Fellowship records appear here once an application is approved in Selection &amp; Award.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {fellowships.map((fel) => (
            <div key={fel.id} className="card p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-gov-navy">{fel.tracking_code}</span>
                    <StatusBadge status={fel.status} />
                  </div>
                  <h2 className="mt-1 font-heading text-lg font-bold text-slate-900">
                    {fel.scholar_name} ({fel.scheme_code})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Institution: {fel.institution} · Tenure:{' '}
                    {fel.start_date ? formatDate(fel.start_date) : '—'} to{' '}
                    {fel.end_date ? formatDate(fel.end_date) : '—'}
                  </p>
                </div>
                <button type="button" onClick={() => setActiveFelId(fel.id)} className="btn-primary text-xs">
                  <Plus className="h-3.5 w-3.5" /> Log Disbursement
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Progress Reports</p>
                  {fel.progress_reports.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">No progress reports submitted yet.</p>
                  ) : (
                    <ul className="mt-2 space-y-2 text-xs">
                      {fel.progress_reports.map((pr) => (
                        <li key={pr.id} className="flex items-center justify-between border-t border-slate-100 pt-2">
                          <span>
                            <strong>{pr.period}</strong> — {pr.remarks}
                          </span>
                          <StatusBadge status={pr.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Stipend Disbursements</p>
                  {fel.disbursements.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">No disbursements logged yet.</p>
                  ) : (
                    <ul className="mt-2 space-y-2 text-xs">
                      {fel.disbursements.map((d) => (
                        <li key={d.id} className="flex items-center justify-between border-t border-slate-100 pt-2">
                          <span>
                            <strong>{d.quarter}</strong> · {formatCurrencyINR(d.amount)} · <code>{d.reference}</code>
                          </span>
                          <StatusBadge status={d.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(activeFelId)}
        onClose={() => !submitting && setActiveFelId('')}
        title="Log Fellowship Stipend Disbursement"
        footer={
          <>
            <button type="button" onClick={() => setActiveFelId('')} disabled={submitting} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" form="disbursement-form" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : 'Save Disbursement'}
            </button>
          </>
        }
      >
        <form id="disbursement-form" onSubmit={logDisbursement} className="space-y-4">
          <FormField
            label="Quarter / Period"
            name="quarter"
            value={form.quarter}
            onChange={(e) => setForm({ ...form, quarter: e.target.value })}
            required
          />
          <FormField
            label="Amount (INR)"
            name="amount"
            type="number"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            required
          />
          <FormField
            label="DBT Transaction Reference"
            name="reference"
            value={form.reference}
            onChange={(e) => setForm({ ...form, reference: e.target.value })}
            placeholder="e.g., DBT-NFST-2027-001"
            required
          />
        </form>
      </Modal>
    </div>
  );
}