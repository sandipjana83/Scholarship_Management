import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock } from 'lucide-react';
import { applicationsApi } from '../../api/applicationsApi';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AlertBanner from '../../components/common/AlertBanner';
import { formatDateTime } from '../../utils/formatters';

export default function ApplicationTimelinePage() {
  const { applicationId } = useParams();
  const [application, setApplication] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    applicationsApi.getById(applicationId).then(setApplication).catch((e) => setError(e.message));
  }, [applicationId]);

  if (error) return <AlertBanner variant="error">{error}</AlertBanner>;
  if (!application) return <LoadingSpinner label="Loading application timeline..." />;

  return (
    <div className="space-y-6">
      <Link to="/student/tracking" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-gov-navy">
        <ArrowLeft className="h-4 w-4" /> Back to Tracking
      </Link>

      <div className="card p-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold text-gov-navy">{application.tracking_code}</p>
          <h1 className="mt-1 font-heading text-xl font-bold text-slate-900">{application.scheme_name}</h1>
        </div>
        <StatusBadge status={application.status} />
      </div>

      <div className="card p-6">
        <h2 className="font-heading text-base font-bold text-slate-900">Application Lifecycle History</h2>
        <ol className="mt-5 space-y-6 border-l-2 border-slate-200 pl-6">
          {(application.timeline || []).map((step, idx) => (
            <li key={idx} className="relative">
              <span className="absolute -left-[33px] top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-white ring-2 ring-gov-navy">
                {idx === application.timeline.length - 1 ? (
                  <Clock className="h-3.5 w-3.5 text-gov-blue" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 text-gov-teal" />
                )}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-slate-900">{step.label}</p>
                <StatusBadge status={step.stage} />
              </div>
              <p className="mt-1 text-sm text-slate-600">{step.note}</p>
              <p className="mt-1 text-xs text-slate-400">
                {formatDateTime(step.timestamp)} · Actor: {step.actor}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
