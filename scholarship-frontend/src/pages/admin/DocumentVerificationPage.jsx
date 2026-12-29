import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileText,
  RefreshCw,
  Download,
  ScanText,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import axiosClient from '../../api/axiosClient';
import { documentsApi } from '../../api/documentsApi';
import { scrutinyApi } from '../../api/scrutinyApi';
import StatusBadge from '../../components/common/StatusBadge';
import AlertBanner from '../../components/common/AlertBanner';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const toList = (res) => (Array.isArray(res) ? res : res?.results ?? []);

const normalizeDoc = (d) => ({
  ...d,
  tracking_code: d.tracking_code ?? d.application_tracking_code ?? String(d.application ?? '').slice(0, 8),
  doc_label: d.doc_label ?? d.requirement_label ?? d.doc_code ?? d.original_filename ?? 'Document',
  student_name: d.student_name ?? d.applicant_name ?? 'Applicant',
  file_name: d.file_name ?? d.original_filename ?? 'Uploaded file',
  verification_status: d.verification_status ?? 'PENDING',
  ocr: d.ocr_result ?? d.ocr_analysis ?? null,
});

export default function DocumentVerificationPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [docs, setDocs] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [liveOcr, setLiveOcr] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [ocrBusy, setOcrBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await documentsApi.list();
      const list = toList(res).map(normalizeDoc);
      setDocs(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0].id);
        setRemarks(list[0].officer_remarks || '');
      }
    } catch (err) {
      addToast(err?.response?.data?.detail || err.message || 'Failed to load documents.', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedId, addToast]);

  useEffect(() => {
    load();
  }, []);

  const activeDoc = docs.find((d) => d.id === selectedId);
  const ocrData = liveOcr && liveOcr.document === selectedId ? liveOcr : activeDoc?.ocr;

  // Fetch latest OCR result whenever officer selects a document
  useEffect(() => {
    if (!selectedId) {
      setLiveOcr(null);
      return;
    }
    let cancelled = false;
    axiosClient
      .get(`/documents/${selectedId}/ocr/`)
      .then((res) => {
        if (!cancelled) setLiveOcr(res.data ?? res);
      })
      .catch(() => {
        if (!cancelled) setLiveOcr(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const handleTriggerOcr = async () => {
    if (!activeDoc) return;
    setOcrBusy(true);
    try {
      await axiosClient.post(`/documents/${activeDoc.id}/ocr/trigger/`);
      const ocrRes = await axiosClient.get(`/documents/${activeDoc.id}/ocr/`);
      setLiveOcr(ocrRes.data ?? ocrRes);
      addToast('OCR analysis refreshed.', 'success');
      await load();
    } catch (err) {
      addToast(err?.response?.data?.detail || err.message || 'Failed to run OCR.', 'error');
    } finally {
      setOcrBusy(false);
    }
  };

  const handleDownload = async () => {
    if (!activeDoc) return;
    try {
      const res = await axiosClient.get(`/documents/${activeDoc.id}/download/`, {
        responseType: 'blob',
      });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: res.headers['content-type'] }));
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      addToast(err?.response?.data?.detail || 'Unable to open document.', 'error');
    }
  };

  const handleDecision = async (decision) => {
    if (!activeDoc) return;
    setBusy(true);
    try {
      await scrutinyApi.verifyDocument(activeDoc.id, { decision, remarks }, user);
      addToast(`Officer decision recorded: ${decision}`, 'success');
      await load();
    } catch (err) {
      addToast(
        err?.response?.data?.error?.message || err?.response?.data?.detail || err.message || 'Decision failed.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading verification queue..." />;

  const confidencePct = Math.round((Number(ocrData?.confidence_score) || 0) * 100);
  const extractedEntries = Object.entries(ocrData?.extracted_fields || {});

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gov-navy">Document Verification Workspace</h1>
          <p className="text-sm text-slate-600">
            Inspect uploaded student certificates alongside advisory OCR findings and record authoritative officer decisions.
          </p>
        </div>
        <button type="button" onClick={load} className="btn-secondary text-xs">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Queue
        </button>
      </div>

      <AlertBanner variant="warning" title="Human-in-the-Loop Verification Policy">
        AI OCR findings below are advisory recommendations only. AI does not verify certificate authenticity. Only an authorized Verification Officer may approve, reject, or raise a deficiency.
      </AlertBanner>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Queue List */}
        <div className="card divide-y divide-slate-200 lg:col-span-4">
          <div className="bg-slate-50 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-600">
            Uploaded Documents ({docs.length})
          </div>
          {docs.length === 0 ? (
            <p className="p-4 text-xs text-slate-500">No documents uploaded yet.</p>
          ) : (
            docs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => {
                  setSelectedId(doc.id);
                  setRemarks(doc.officer_remarks || '');
                }}
                className={`w-full px-4 py-3.5 text-left transition-colors ${
                  doc.id === selectedId ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-gov-navy">{doc.tracking_code}</span>
                  <StatusBadge status={doc.verification_status} />
                </div>
                <p className="mt-1 text-sm font-medium text-slate-900">{doc.doc_label}</p>
                <p className="text-xs text-slate-500">
                  {doc.student_name} · v{doc.version ?? 1}
                </p>
              </button>
            ))
          )}
        </div>

        {/* Review Panel */}
        <div className="card p-6 lg:col-span-8 space-y-5">
          {activeDoc ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="font-heading text-lg font-bold text-slate-900">{activeDoc.doc_label}</h2>
                  <p className="text-xs text-slate-500">
                    Applicant: <strong>{activeDoc.student_name}</strong> · Tracking:{' '}
                    <span className="font-mono">{activeDoc.tracking_code}</span> · File:{' '}
                    <code>{activeDoc.file_name}</code>
                  </p>
                </div>
                <StatusBadge status={activeDoc.verification_status} />
              </div>

              {/* Document Preview & Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm">
                <div className="flex items-center gap-3">
                  <FileText className="h-6 w-6 text-gov-navy" />
                  <div>
                    <p className="font-medium text-slate-900">{activeDoc.file_name}</p>
                    <p className="text-xs text-slate-500">
                      OCR Status: <strong>{ocrData?.status || 'PENDING'}</strong>
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-white px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200">
                    OCR Confidence: {confidencePct}%
                  </span>
                  <button
                    type="button"
                    onClick={handleTriggerOcr}
                    disabled={ocrBusy}
                    className="btn-secondary text-xs"
                  >
                    <ScanText className="h-3.5 w-3.5" />
                    {ocrBusy ? 'Running OCR...' : 'Re-run OCR'}
                  </button>
                  <button type="button" onClick={handleDownload} className="btn-secondary text-xs">
                    <Download className="h-3.5 w-3.5" /> View File
                  </button>
                </div>
              </div>

              {/* Advisory OCR Summary */}
              <div className="rounded-md border border-slate-200 p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wide text-gov-blue">
                  Advisory OCR Extraction ({ocrData?.ocr_engine || 'pymupdf / tesseract'})
                </p>

                {extractedEntries.length > 0 ? (
                  <div className="grid gap-2 sm:grid-cols-2 text-sm">
                    {extractedEntries.map(([k, v]) => (
                      <div key={k} className="rounded bg-slate-50 px-3 py-2">
                        <span className="text-xs text-slate-500 block">{k.replace(/_/g, ' ')}</span>
                        <span className="font-medium text-slate-900">{String(v)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    No structured fields extracted yet. Click <strong>Re-run OCR</strong> if status is PENDING.
                  </p>
                )}

                {ocrData?.inconsistencies?.length > 0 && (
                  <div className="rounded bg-amber-50 p-3 text-xs text-amber-900 border border-amber-200">
                    <strong>Potential Inconsistencies Flagged (Advisory):</strong>
                    <ul className="mt-1 list-disc pl-4">
                      {ocrData.inconsistencies.map((inc, i) => (
                        <li key={i}>{inc}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {ocrData?.raw_text && (
                  <details className="text-xs text-slate-600">
                    <summary className="cursor-pointer font-semibold text-gov-navy">
                      View Raw OCR Text Preview
                    </summary>
                    <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded bg-slate-50 p-3 font-mono text-[11px] border border-slate-200">
                      {ocrData.raw_text.slice(0, 1500)}
                    </pre>
                  </details>
                )}
              </div>

              {/* Officer Decision Form */}
              <div className="space-y-3 border-t border-slate-200 pt-4">
                <label className="block text-sm font-semibold text-slate-900">Officer Verification Remarks</label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter verification note or deficiency instructions for the student..."
                  className="input-field"
                />
                <div className="flex flex-wrap gap-2.5">
                  <button type="button" disabled={busy} onClick={() => handleDecision('VERIFIED')} className="btn-teal">
                    <CheckCircle2 className="h-4 w-4" /> Mark Verified
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDecision('DEFICIENT')}
                    className="btn-secondary border-amber-400 text-amber-900 hover:bg-amber-50"
                  >
                    <AlertTriangle className="h-4 w-4" /> Raise Deficiency
                  </button>
                  <button type="button" disabled={busy} onClick={() => handleDecision('REJECTED')} className="btn-danger">
                    <XCircle className="h-4 w-4" /> Reject Document
                  </button>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">Select a document from the queue to inspect.</p>
          )}
        </div>
      </div>
    </div>
  );
}