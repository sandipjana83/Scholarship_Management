import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import axiosClient from '../../api/axiosClient';
import { scrutinyApi } from '../../api/scrutinyApi';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import AlertBanner from '../../components/common/AlertBanner';
import { formatDate } from '../../utils/formatters';

const toList = (res) => (Array.isArray(res) ? res : res?.results ?? []);

export default function DeficiencyManagementPage() {
  const { addToast } = useToast();
  const [deficiencies, setDeficiencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resolvingId, setResolvingId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await scrutinyApi.listDeficiencies();
      setDeficiencies(toList(res));
    } catch (err) {
      setError(
        err?.response?.data?.error?.message ||
          err?.response?.data?.detail ||
          err?.message ||
          'Failed to load deficiencies.'
      );
      setDeficiencies([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleResolve = async (id) => {
    setResolvingId(id);
    try {
      await axiosClient.post(`/verification/deficiencies/${id}/resolve/`);
      addToast('Deficiency marked as resolved.', 'success');
      await load();
    } catch (err) {
      addToast(
        err?.response?.data?.error?.message ||
          err?.response?.data?.detail ||
          err?.message ||
          'Failed to resolve deficiency.',
        'error'
      );
    } finally {
      setResolvingId('');
    }
  };

  const columns = [
    {
      header: 'Tracking ID',
      accessor: 'tracking_code',
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-gov-navy">
          {r.tracking_code || String(r.application || '').slice(0, 8)}
        </span>
      ),
    },
    {
      header: 'Student',
      accessor: 'student_name',
      render: (r) => r.student_name || 'Applicant',
    },
    {
      header: 'Document',
      accessor: 'doc_label',
      render: (r) => r.doc_label || 'Application-level',
    },
    {
      header: 'Officer Reason',
      accessor: 'reason',
      render: (r) => <span className="text-xs">{r.reason || '—'}</span>,
    },
    {
      header: 'Student Response',
      accessor: 'resubmitted_filename',
      render: (r) => (
        <span className="text-xs text-slate-600">
          {r.resubmitted_filename || r.student_response || (r.resubmitted_document ? 'Document re-uploaded' : 'Pending student upload')}
        </span>
      ),
    },
    {
      header: 'Due Date',
      accessor: 'due_date',
      render: (r) => (r.due_date ? formatDate(r.due_date) : '—'),
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => <StatusBadge status={r.status || 'OPEN'} />,
    },
    {
      header: 'Action',
      key: 'action',
      render: (r) =>
        r.status !== 'RESOLVED' ? (
          <button
            type="button"
            disabled={resolvingId === r.id}
            onClick={() => handleResolve(r.id)}
            className="btn-teal px-2.5 py-1 text-xs disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {resolvingId === r.id ? 'Resolving...' : 'Resolve'}
          </button>
        ) : (
          <span className="text-xs text-slate-400">Closed</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gov-navy">Deficiency Management</h1>
          <p className="text-sm text-slate-600">
            Track open document deficiencies, student re-uploads, and resolution status.
          </p>
        </div>
        <button type="button" onClick={load} disabled={loading} className="btn-secondary text-xs">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      <DataTable
        columns={columns}
        data={deficiencies}
        loading={loading}
        searchPlaceholder="Search student, tracking ID, document..."
        emptyTitle="No deficiencies raised yet"
      />
    </div>
  );
}