import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { applicationsApi } from '../../api/applicationsApi';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import { APPLICATION_STATUSES } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';

export default function ApplicationManagementPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [schemeFilter, setSchemeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    setLoading(true);
    applicationsApi
      .list({ scheme_code: schemeFilter, status: statusFilter })
      .then(setApplications)
      .finally(() => setLoading(false));
  }, [schemeFilter, statusFilter]);

  const exportCsv = () => {
    const header = ['Tracking Code', 'Student Name', 'Scheme', 'State', 'Status', 'Submitted Date'];
    const rows = applications.map((a) => [
      a.tracking_code,
      a.student_name,
      a.scheme_code,
      a.state,
      a.status,
      formatDate(a.submitted_at),
    ]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mota_applications_export.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const columns = [
    { header: 'Tracking Code', accessor: 'tracking_code', render: (r) => <span className="font-mono text-xs font-semibold text-gov-navy">{r.tracking_code}</span> },
    { header: 'Applicant', accessor: 'student_name' },
    { header: 'Scheme', accessor: 'scheme_code', render: (r) => <span className="font-semibold">{r.scheme_code}</span> },
    { header: 'State', accessor: 'state' },
    { header: 'Status', accessor: 'status', render: (r) => <StatusBadge status={r.status} /> },
    { header: 'Submitted', accessor: 'submitted_at', render: (r) => formatDate(r.submitted_at) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gov-navy">Application Management</h1>
          <p className="text-sm text-slate-600">Filter, search, and export scholarship applications across all states and schemes.</p>
        </div>
        <button type="button" onClick={exportCsv} className="btn-secondary">
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      <DataTable
        columns={columns}
        data={applications}
        loading={loading}
        searchPlaceholder="Search applicant, tracking ID, state..."
        filterSlot={
          <>
            <select value={schemeFilter} onChange={(e) => setSchemeFilter(e.target.value)} className="input-field w-36 text-xs" aria-label="Filter by scheme">
              <option value="ALL">All Schemes</option>
              <option value="NFST">NFST</option>
              <option value="NOS">NOS</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-44 text-xs" aria-label="Filter by status">
              <option value="ALL">All Statuses</option>
              {Object.keys(APPLICATION_STATUSES).map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </>
        }
      />
    </div>
  );
}
