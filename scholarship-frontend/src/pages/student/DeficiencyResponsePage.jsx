import React, { useEffect, useState, useCallback } from 'react';
import { Upload, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { scrutinyApi } from '../../api/scrutinyApi';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import AlertBanner from '../../components/common/AlertBanner';
import { formatDate } from '../../utils/formatters';
import { validateFileUpload } from '../../utils/validators';

const toList = (res) => (Array.isArray(res) ? res : res?.results ?? []);

export default function DeficiencyResponsePage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [deficiencies, setDeficiencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState({});
  const [files, setFiles] = useState({});
  const [submittingId, setSubmittingId] = useState('');

  const load = useCallback(async () => {
    if (!user?.id) return;
    setError('');
    try {
      const res = await scrutinyApi.listDeficiencies();
      setDeficiencies(toList(res));
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Failed to load deficiency notices.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (def) => {
    const responseText = (notes[def.id] || '').trim();
    if (!responseText) {
      addToast('Please enter a brief explanation of your updated document.', 'error');
      return;
    }

    setSubmittingId(def.id);
    try {
      await scrutinyApi.respondToDeficiency(def.id, {
        student_response: responseText,
        file_name: files[def.id]?.name || '',
      });
      setNotes((prev) => ({ ...prev, [def.id]: '' }));
      setFiles((prev) => ({ ...prev, [def.id]: null }));
      addToast('Deficiency response submitted for officer re-verification.', 'success');
      await load();
    } catch (err) {
      const msg = err.response?.data
        ? JSON.stringify(err.response.data)
        : err.message || 'Failed to submit deficiency response.';
      addToast(msg, 'error');
    } finally {
      setSubmittingId('');
    }
  };

  if (loading) return <LoadingSpinner label="Checking deficiency notices..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-gov-navy">Deficiency Response</h1>
        <p className="text-sm text-slate-600">
          Review officer remarks and upload corrected documents before the due date.
        </p>
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {deficiencies.length === 0 ? (
        <EmptyState
          title="No deficiency notices"
          description="All your submitted documents are currently clear of deficiency requests."
        />
      ) : (
        <div className="space-y-5">
          {deficiencies.map((def) => {
            const raisedBy =
              def.raised_by_name ||
              def.raised_by?.full_name ||
              (typeof def.raised_by === 'string' ? def.raised_by : 'Verification Officer');
            const docLabel = def.doc_label || def.document_type || 'Application Document';
            const trackingCode = def.tracking_code || def.application_id || '';

            return (
              <div key={def.id} className="card p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    {trackingCode && (
                      <span className="font-mono text-xs font-semibold text-gov-navy">
                        {trackingCode}
                      </span>
                    )}
                    <h2 className="font-heading text-lg font-bold text-slate-900">{docLabel}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">
                      Due: {def.due_date ? formatDate(def.due_date) : 'Not specified'}
                    </span>
                    <StatusBadge status={def.status ?? 'OPEN'} />
                  </div>
                </div>

                <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                  <p className="font-semibold">Officer Remark ({raisedBy}):</p>
                  <p className="mt-1">{def.reason}</p>
                  {def.ai_explanation_draft && (
                    <p className="mt-2 border-t border-amber-200 pt-2 text-xs text-amber-900">
                      <strong>Guidance:</strong> {def.ai_explanation_draft}
                    </p>
                  )}
                </div>

                {def.status === 'OPEN' ? (
                  <div className="space-y-3">
                    <textarea
                      rows={3}
                      value={notes[def.id] || ''}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [def.id]: e.target.value }))
                      }
                      placeholder="Explain what you updated (e.g., Re-scanned Ph.D. Admission Proof at 300 DPI showing registrar seal)..."
                      className="input-field"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="btn-secondary cursor-pointer text-xs">
                        <Upload className="h-4 w-4" />
                        {files[def.id]
                          ? files[def.id].name
                          : 'Attach Corrected Document (PDF/JPG/PNG)'}
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const err = validateFileUpload(f, 5);
                            if (err) {
                              addToast(err, 'error');
                              e.target.value = '';
                            } else {
                              setFiles((prev) => ({ ...prev, [def.id]: f }));
                            }
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={submittingId === def.id}
                        onClick={() => handleSubmit(def)}
                        className="btn-primary disabled:opacity-60"
                      >
                        <Send className="h-4 w-4" />
                        {submittingId === def.id ? 'Submitting...' : 'Submit Response'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-600">
                    <strong>Your Response:</strong> {def.student_response || 'Submitted'}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}