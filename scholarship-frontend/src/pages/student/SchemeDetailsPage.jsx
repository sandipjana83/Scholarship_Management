import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, FileCheck, CheckSquare } from 'lucide-react';
import { schemesApi } from '../../api/schemesApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AlertBanner from '../../components/common/AlertBanner';
import DemoConfigNotice from '../../components/common/DemoConfigNotice';
import { formatDate } from '../../utils/formatters';

export default function SchemeDetailsPage() {
  const { schemeId } = useParams();
  const [scheme, setScheme] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    schemesApi.getById(schemeId).then(setScheme).catch((e) => setError(e.message));
  }, [schemeId]);

  if (error) return <AlertBanner variant="error">{error}</AlertBanner>;
  if (!scheme) return <LoadingSpinner label="Loading scheme guidelines..." />;

  return (
    <div className="space-y-6">
      <Link to="/student/schemes" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-gov-navy">
        <ArrowLeft className="h-4 w-4" /> Back to Schemes
      </Link>

      <div className="card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <span className="rounded bg-gov-navy px-2.5 py-0.5 text-xs font-bold text-white">
              {scheme.code} · {scheme.academic_year}
            </span>
            <h1 className="mt-2 font-heading text-2xl font-bold text-slate-900">{scheme.name}</h1>
            <p className="mt-2 max-w-3xl text-sm text-slate-600">{scheme.summary}</p>
            <p className="mt-3 text-xs text-slate-500">
              Application Deadline: <strong className="text-slate-900">{formatDate(scheme.deadline)}</strong> · Indicative Slots: <strong className="text-slate-900">{scheme.total_slots}</strong>
            </p>
          </div>
          <Link to={`/student/apply/${scheme.id}`} className="btn-primary shrink-0">
            Start Application <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <DemoConfigNotice />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card p-6">
          <div className="flex items-center gap-2 text-gov-navy">
            <CheckSquare className="h-5 w-5" />
            <h2 className="font-heading text-base font-bold">Configurable Eligibility Rules (Demo)</h2>
          </div>
          <ul className="mt-4 divide-y divide-slate-100 text-sm">
            {(scheme.rules || []).map((rule) => (
              <li key={rule.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-medium text-slate-900">{rule.label}</p>
                  <p className="text-xs text-slate-500">Rule Key: <code>{rule.rule_key}</code></p>
                </div>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                  {rule.operator} {rule.expected_value}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-2 text-gov-teal">
            <FileCheck className="h-5 w-5" />
            <h2 className="font-heading text-base font-bold">Required Documents Checklist</h2>
          </div>
          <ul className="mt-4 divide-y divide-slate-100 text-sm">
            {(scheme.required_documents || []).map((doc) => (
              <li key={doc.code} className="py-2.5">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-slate-900">{doc.label}</p>
                  <span className="text-xs font-semibold text-gov-teal">{doc.mandatory ? 'Mandatory' : 'Optional'}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  OCR checks fields: {(doc.required_fields || []).join(', ')}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
