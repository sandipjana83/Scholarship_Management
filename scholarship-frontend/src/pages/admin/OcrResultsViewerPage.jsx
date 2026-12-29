import React, { useEffect, useState } from 'react';
import { ScanText, AlertCircle } from 'lucide-react';
import { documentsApi } from '../../api/documentsApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AlertBanner from '../../components/common/AlertBanner';
import StatusBadge from '../../components/common/StatusBadge';

export default function OcrResultsViewerPage() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    documentsApi.list().then(setDocs).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading OCR extraction reports..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-gov-navy">OCR Results Viewer</h1>
        <p className="text-sm text-slate-600">Inspect structured extractions, missing required fields, and potential cross-document inconsistencies.</p>
      </div>

      <AlertBanner variant="info" title="Advisory Output Only">
        All OCR confidence scores, extracted fields, and mismatch alerts assist officers during scrutiny and never trigger automatic acceptance or rejection.
      </AlertBanner>

      <div className="space-y-4">
        {docs.map((doc) => {
          const ocr = doc.ocr_analysis || {};
          return (
            <div key={doc.id} className="card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <ScanText className="h-5 w-5 text-gov-blue" />
                  <div>
                    <h2 className="font-heading text-base font-bold text-slate-900">
                      {doc.doc_label} · <span className="font-mono text-xs text-gov-navy">{doc.tracking_code}</span>
                    </h2>
                    <p className="text-xs text-slate-500">
                      Detected Type: <strong>{ocr.detected_doc_type}</strong> · Engine: {ocr.ocr_engine} · Confidence: <strong>{Math.round((ocr.confidence_score || 0) * 100)}%</strong>
                    </p>
                  </div>
                </div>
                <StatusBadge status={doc.verification_status} />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {Object.entries(ocr.extracted_fields || {}).map(([k, v]) => (
                  <div key={k} className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                    <span className="block font-mono text-[11px] uppercase text-slate-500">{k}</span>
                    <span className="font-medium text-slate-900">{String(v)}</span>
                  </div>
                ))}
              </div>

              {(ocr.missing_fields?.length > 0 || ocr.inconsistencies?.length > 0) && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {ocr.missing_fields?.length > 0 && (
                    <div className="rounded border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                      <p className="font-semibold flex items-center gap-1"><AlertCircle className="h-3.5 w-3.5" /> Missing Required Fields</p>
                      <p className="mt-1 font-mono">{ocr.missing_fields.join(', ')}</p>
                    </div>
                  )}
                  {ocr.inconsistencies?.length > 0 && (
                    <div className="rounded border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                      <p className="font-semibold">Potential Inconsistencies</p>
                      <ul className="mt-1 list-disc pl-4">
                        {ocr.inconsistencies.map((item, idx) => <li key={idx}>{item}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
