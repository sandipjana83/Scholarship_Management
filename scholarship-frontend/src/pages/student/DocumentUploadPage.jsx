import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Upload, FileText, CheckCircle2, Send, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { applicationsApi } from '../../api/applicationsApi';
import { documentsApi } from '../../api/documentsApi';
import { schemesApi } from '../../api/schemesApi';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AlertBanner from '../../components/common/AlertBanner';
import { validateFileUpload } from '../../utils/validators';
import { formatDateTime } from '../../utils/formatters';

const toList = (res) => (Array.isArray(res) ? res : res?.results ?? []);
const UPLOAD_ALLOWED_STATUSES = new Set(['DRAFT', 'DEFICIENCY_RAISED']);

export default function DocumentUploadPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applications, setApplications] = useState([]);
  const [schemes, setSchemes] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState('');
  const [documents, setDocuments] = useState([]);
  const [uploadingKey, setUploadingKey] = useState('');
  const [submittingApp, setSubmittingApp] = useState(false);

  const loadDocuments = async (appId) => {
    if (!appId) {
      setDocuments([]);
      return;
    }
    const docsRes = await documentsApi.list(appId);
    setDocuments(toList(docsRes));
  };

  useEffect(() => {
    if (!user?.id) return;
    let isMounted = true;

    const loadData = async () => {
      setLoading(true);
      setError('');
      try {
        const [appsRes, schRes] = await Promise.all([
          applicationsApi.list({ student_id: user.id }),
          schemesApi.list(),
        ]);
        if (!isMounted) return;

        const apps = toList(appsRes);
        const schList = toList(schRes);
        setApplications(apps);
        setSchemes(schList);

        if (apps.length > 0) {
          const urlAppId = searchParams.get('app');
          const targetId =
            urlAppId && apps.some((a) => a.id === urlAppId) ? urlAppId : apps[0].id;
          setSelectedAppId(targetId);
          await loadDocuments(targetId);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.response?.data?.detail || err.message || 'Failed to load documents.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadData();
    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const handleSelectApp = async (appId) => {
    setSelectedAppId(appId);
    setSearchParams({ app: appId });
    setError('');
    try {
      await loadDocuments(appId);
    } catch (err) {
      addToast(err.response?.data?.detail || err.message || 'Failed to load documents.', 'error');
    }
  };

  const handleFileChange = async (reqDoc, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationErr = validateFileUpload(file, 5);
    if (validationErr) {
      addToast(validationErr, 'error');
      e.target.value = '';
      return;
    }

    const docKey = reqDoc.id ?? reqDoc.code;
    const docLabel = reqDoc.label ?? reqDoc.name ?? reqDoc.document_type ?? 'Document';

    setUploadingKey(docKey);
    try {
      await documentsApi.upload({
        application_id: selectedAppId,
        requirement_id: reqDoc.id,
        file,
      });
      await loadDocuments(selectedAppId);
      addToast(`${docLabel} uploaded and queued for AI OCR pre-screening.`, 'success');
    } catch (err) {
      const msg =
        err.response?.data?.error?.message ||
        err.response?.data?.detail ||
        (err.response?.data ? JSON.stringify(err.response.data) : err.message) ||
        'Upload failed.';
      addToast(msg, 'error');
    } finally {
      setUploadingKey('');
      e.target.value = '';
    }
  };

  const handleSubmitApplication = async () => {
    if (!selectedAppId) return;
    setSubmittingApp(true);
    try {
      const updated = await applicationsApi.submit(selectedAppId);
      setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      addToast('Application submitted successfully for verification!', 'success');
      navigate('/student/tracking');
    } catch (err) {
      const msg =
        err.response?.data?.error?.message ||
        err.response?.data?.detail ||
        err.message ||
        'Could not submit application.';
      addToast(msg, 'error');
    } finally {
      setSubmittingApp(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading document checklist..." />;

  const activeApp = applications.find((a) => a.id === selectedAppId);
  const activeSchemeId = activeApp?.scheme_id ?? activeApp?.scheme?.id ?? activeApp?.scheme;
  const activeScheme = schemes.find((s) => s.id === activeSchemeId);
  const requiredDocs = activeScheme?.document_requirements || activeScheme?.required_documents || [];

  const getUploaded = (reqDoc) =>
    documents.find(
      (d) =>
        (reqDoc.id && d.requirement === reqDoc.id) ||
        (reqDoc.code && (d.doc_code ?? d.document_type) === reqDoc.code)
    );

  const mandatoryDocs = requiredDocs.filter((r) => r.is_mandatory ?? r.mandatory ?? false);
  const uploadedMandatoryCount = mandatoryDocs.filter((r) => Boolean(getUploaded(r))).length;
  const allMandatoryUploaded = uploadedMandatoryCount === mandatoryDocs.length;
  const canUpload = activeApp && UPLOAD_ALLOWED_STATUSES.has(activeApp.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gov-navy">
            Document Upload &amp; Management
          </h1>
          <p className="text-sm text-slate-600">
            Upload PDF, JPG, or PNG files (max 5 MB). Files are stored privately and pre-screened via OCR.
          </p>
        </div>
        {applications.length > 0 && (
          <select
            value={selectedAppId}
            onChange={(e) => handleSelectApp(e.target.value)}
            className="input-field sm:w-72"
            aria-label="Select application"
          >
            {applications.map((a) => {
              const code = a.scheme_code ?? a.scheme?.code ?? 'SCHEME';
              const tracking = a.tracking_code ?? a.application_number ?? a.id;
              return (
                <option key={a.id} value={a.id}>
                  {tracking} ({code}) · {a.status}
                </option>
              );
            })}
          </select>
        )}
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      <AlertBanner variant="info" title="AI Pre-Screening & Privacy Notice">
        Uploaded certificates are encrypted in private storage. AI OCR checks legibility and extracts key fields to assist officers, but only an authorized Verification Officer approves or rejects documents.
      </AlertBanner>

      {!activeApp ? (
        <div className="card p-6 text-sm text-slate-600">
          Start an application on <strong>Apply Online</strong> first to upload scheme documents.
        </div>
      ) : (
        <>
          {/* Progress Bar */}
          <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-700">
              <strong>Checklist Progress:</strong> {uploadedMandatoryCount} of {mandatoryDocs.length}{' '}
              mandatory documents uploaded
            </div>
            <StatusBadge status={activeApp.status} />
          </div>

          {!canUpload && (
            <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <Lock className="h-4 w-4 shrink-0" />
              <span>
                This application is locked (<strong>{activeApp.status}</strong>). Uploads are enabled only for drafts or open deficiency requests.
              </span>
            </div>
          )}

          {requiredDocs.length === 0 ? (
            <div className="card p-6 text-sm text-slate-600">
              No required documents are configured for this scheme yet.
            </div>
          ) : (
            <div className="space-y-4">
              {requiredDocs.map((reqDoc) => {
                const docKey = reqDoc.id ?? reqDoc.code;
                const docLabel = reqDoc.label ?? reqDoc.name ?? reqDoc.document_type ?? 'Document';
                const uploaded = getUploaded(reqDoc);
                const fileName = uploaded?.original_filename ?? uploaded?.file_name ?? 'Uploaded file';
                const uploadedAt = uploaded?.created_at ?? uploaded?.uploaded_at;

                return (
                  <div
                    key={docKey}
                    className="card p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-gov-navy" />
                        <h2 className="font-semibold text-slate-900">{docLabel}</h2>
                        {(reqDoc.is_mandatory ?? reqDoc.mandatory) && (
                          <span className="text-xs font-medium text-red-600">*Required</span>
                        )}
                      </div>
                      {uploaded ? (
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                          <span className="font-mono">{fileName}</span>
                          <span>
                            (v{uploaded.version ?? 1})
                            {uploadedAt ? ` · ${formatDateTime(uploadedAt)}` : ''}
                          </span>
                          <StatusBadge status={uploaded.verification_status ?? 'PENDING'} />
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">
                          Not uploaded yet. Expected fields:{' '}
                          {(reqDoc.required_fields || []).join(', ') || 'Standard certificate fields'}
                        </p>
                      )}
                    </div>

                    {canUpload && (
                      <label
                        className={`btn-secondary shrink-0 ${
                          uploadingKey === docKey
                            ? 'opacity-60 pointer-events-none'
                            : 'cursor-pointer'
                        }`}
                      >
                        <Upload className="h-4 w-4" />
                        {uploadingKey === docKey
                          ? 'Uploading...'
                          : uploaded
                          ? 'Upload New Version'
                          : 'Select File'}
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="hidden"
                          disabled={uploadingKey === docKey}
                          onChange={(e) => handleFileChange(reqDoc, e)}
                        />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeApp.status === 'DRAFT' && (
            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
              <p className="text-xs text-slate-500">
                {allMandatoryUploaded
                  ? 'All mandatory documents uploaded. Ready to submit.'
                  : 'Upload all *Required documents to enable final submission.'}
              </p>
              <button
                type="button"
                disabled={!allMandatoryUploaded || submittingApp}
                onClick={handleSubmitApplication}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="h-4 w-4" />
                {submittingApp ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}