import React, { useCallback, useEffect, useState } from 'react';
import { Play, RefreshCw } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { applicationsApi } from '../../api/applicationsApi';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AlertBanner from '../../components/common/AlertBanner';
import { formatDateTime } from '../../utils/formatters';

const toList = (res) => (Array.isArray(res) ? res : res?.results ?? []);

const formatValue = (val) => {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
};

export default function EligibilityReviewPage() {
  const { addToast } = useToast();
  const [apps, setApps] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [assessments, setAssessments] = useState([]);
  const [activeAssessmentId, setActiveAssessmentId] = useState('');
  const [loadingApps, setLoadingApps] = useState(true);
  const [loadingAssessments, setLoadingAssessments] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    applicationsApi
      .list()
      .then((res) => {
        const list = toList(res);
        setApps(list);
        if (list.length > 0) setSelectedId(list[0].id);
      })
      .catch((err) => {
        setError(err?.response?.data?.detail || err.message || 'Failed to load applications.');
      })
      .finally(() => setLoadingApps(false));
  }, []);

  const loadAssessments = useCallback(async (appId) => {
    if (!appId) {
      setAssessments([]);
      setActiveAssessmentId('');
      return;
    }
    setLoadingAssessments(true);
    setError('');
    try {
      const res = await axiosClient.get(`/eligibility/applications/${appId}/assessments/`);
      const list = toList(res.data ?? res);
      setAssessments(list);
      setActiveAssessmentId(list[0]?.id || '');
    } catch (err) {
      setAssessments([]);
      setActiveAssessmentId('');
      setError(
        err?.response?.data?.error?.message ||
          err?.response?.data?.detail ||
          err.message ||
          'Failed to load eligibility assessments.'
      );
    } finally {
      setLoadingAssessments(false);
    }
  }, []);

  useEffect(() => {
    loadAssessments(selectedId);
  }, [selectedId, loadAssessments]);

  const handleRunAssessment = async () => {
    if (!selectedId) return;
    setRunning(true);
    setError('');
    try {
      const res = await axiosClient.post(`/eligibility/applications/${selectedId}/assess/`, {});
      const created = res.data ?? res;
      addToast(
        `Eligibility assessment v${created.assessment_version || 1} completed (${created.overall_result}).`,
        'success'
      );
      await loadAssessments(selectedId);
    } catch (err) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.detail ||
        err.message ||
        'Failed to run eligibility assessment.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setRunning(false);
    }
  };

  if (loadingApps) return <LoadingSpinner label="Loading eligibility scorecards..." />;

  const active = apps.find((a) => a.id === selectedId);
  const currentAssessment =
    assessments.find((a) => a.id === activeAssessmentId) || assessments[0] || null;
  const conditions = currentAssessment?.conditions || [];
  const passedCount = conditions.filter((c) => String(c.status).toLowerCase() === 'passed').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gov-navy">Eligibility Review</h1>
          <p className="text-sm text-slate-600">
            Rule-by-rule advisory eligibility evaluation against configurable NFST/NOS demonstration scheme rules.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="input-field sm:w-80"
            aria-label="Select application"
          >
            {apps.map((a) => (
              <option key={a.id} value={a.id}>
                {a.tracking_code} — {a.student_name} ({a.scheme_code})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleRunAssessment}
            disabled={!selectedId || running}
            className="btn-primary text-xs"
          >
            <Play className="h-3.5 w-3.5" />
            {running ? 'Evaluating...' : 'Run Assessment'}
          </button>
          <button
            type="button"
            onClick={() => loadAssessments(selectedId)}
            disabled={!selectedId || loadingAssessments}
            className="btn-secondary text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <AlertBanner variant="info" title="Advisory Recommendation">
        {currentAssessment?.advisory_notice ||
          'The rule engine compares applicant profile and uploaded document records against configured demonstration rules. Final eligibility and selection decisions remain strictly under authorized human officials.'}
      </AlertBanner>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {!active ? (
        <div className="card p-8 text-center text-sm text-slate-500">
          No applications available to review.
        </div>
      ) : loadingAssessments ? (
        <LoadingSpinner label="Loading assessment history..." />
      ) : !currentAssessment ? (
        <div className="card p-8 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700">
            No eligibility assessment has been run for <strong>{active.tracking_code}</strong> yet.
          </p>
          <button
            type="button"
            onClick={handleRunAssessment}
            disabled={running}
            className="btn-primary text-xs mx-auto"
          >
            <Play className="h-3.5 w-3.5" />
            {running ? 'Evaluating...' : 'Run Eligibility Assessment Now'}
          </button>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
            <div>
              <p className="font-heading text-base font-bold text-slate-900">
                {active.student_name} · {active.scheme_code}
              </p>
              <p className="text-xs text-slate-600">
                Advisory Scorecard: <strong>{passedCount} / {conditions.length}</strong> rules passed ·
                Status: <strong className="uppercase">{currentAssessment.assessment_status}</strong> ·
                Result: <strong className="uppercase">{currentAssessment.overall_result}</strong>
              </p>
              {currentAssessment.summary && (
                <p className="mt-1 text-xs text-slate-500">{currentAssessment.summary}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              {assessments.length > 1 && (
                <select
                  value={currentAssessment.id}
                  onChange={(e) => setActiveAssessmentId(e.target.value)}
                  className="input-field text-xs py-1"
                  aria-label="Assessment history version"
                >
                  {assessments.map((item) => (
                    <option key={item.id} value={item.id}>
                      v{item.assessment_version} ({formatDateTime(item.created_at)})
                    </option>
                  ))}
                </select>
              )}
              <StatusBadge status={active.status} />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-white text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-5 py-3">Rule</th>
                  <th className="px-5 py-3">Expected</th>
                  <th className="px-5 py-3">Applicant / Document Value</th>
                  <th className="px-5 py-3">Advisory Status</th>
                  <th className="px-5 py-3">Explanation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {conditions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-6 text-center text-xs text-slate-500">
                      No active rules were evaluated in this run.
                    </td>
                  </tr>
                ) : (
                  conditions.map((r, idx) => (
                    <tr key={r.rule_code || r.rule_key || idx}>
                      <td className="px-5 py-3 font-medium text-slate-900">
                        {r.rule || r.label || r.rule_code}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs">{formatValue(r.expected_value ?? r.expected)}</td>
                      <td className="px-5 py-3 font-mono text-xs">{formatValue(r.actual_value ?? r.actual)}</td>
                      <td className="px-5 py-3">
                        <StatusBadge status={String(r.status || 'inconclusive').toUpperCase()} />
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600">{r.explanation || r.note || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}