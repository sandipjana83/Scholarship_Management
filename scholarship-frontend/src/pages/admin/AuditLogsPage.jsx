import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { auditApi } from '../../api/auditApi';
import DataTable from '../../components/common/DataTable';
import AlertBanner from '../../components/common/AlertBanner';
import { formatDateTime } from '../../utils/formatters';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await auditApi.list();
      setLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      const status = err?.response?.status;
      const serverMsg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.detail ||
        err?.message ||
        'Failed to load audit logs.';
      setError(
        status === 403
          ? 'Access denied: only authorized administrators/officials can view immutable audit logs.'
          : serverMsg
      );
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const columns = [
    {
      header: 'Timestamp',
      accessor: 'created_at',
      render: (r) => (
        <span className="whitespace-nowrap text-xs">
          {r.created_at ? formatDateTime(r.created_at) : '—'}
        </span>
      ),
    },
    { header: 'Actor', accessor: 'actor_name' },
    {
      header: 'Role',
      accessor: 'actor_role',
      render: (r) => <span className="font-mono text-xs text-slate-600">{r.actor_role}</span>,
    },
    {
      header: 'Action',
      accessor: 'action',
      render: (r) => (
        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-gov-navy">
          {r.action}
        </span>
      ),
    },
    {
      header: 'Entity',
      accessor: 'entity_id',
      render: (r) => (
        <span className="font-mono text-xs" title={`${r.entity_type}:${r.entity_id}`}>
          {r.entity_type}:{r.entity_id.length > 14 ? `${r.entity_id.slice(0, 8)}…` : r.entity_id}
        </span>
      ),
    },
    {
      header: 'Summary',
      accessor: 'summary',
      render: (r) => <span className="text-xs text-slate-700">{r.summary}</span>,
    },
    {
      header: 'IP',
      accessor: 'ip_address',
      render: (r) => <span className="font-mono text-xs text-slate-500">{r.ip_address}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gov-navy">Immutable Audit Logs</h1>
          <p className="text-sm text-slate-600">
            Complete accountability trail of authentication, scheme edits, document verification, and selection decisions.
          </p>
        </div>

        <button
          type="button"
          onClick={loadLogs}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && <AlertBanner type="error" message={error} />}

      <DataTable
        columns={columns}
        data={logs}
        loading={loading}
        searchPlaceholder="Search actor, action, entity ID..."
        pageSize={10}
      />
    </div>
  );
}