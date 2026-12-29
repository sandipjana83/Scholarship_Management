import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { applicationsApi } from '../../api/applicationsApi';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import AlertBanner from '../../components/common/AlertBanner';
import { formatDate } from '../../utils/formatters';

const toList = (res) => (Array.isArray(res) ? res : res?.results ?? []);
const PROTECTED_STATUSES = ['SELECTED', 'FELLOWSHIP_ACTIVE', 'DISBURSED'];

export default function ApplicationTrackingPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sendingId, setSendingId] = useState('');
  const [deletingId, setDeletingId] = useState('');

  useEffect(() => {
    if (!user?.id) return;

    let isMounted = true;
    setLoading(true);
    setError('');

    applicationsApi
      .list({ student_id: user.id })
      .then((res) => {
        if (isMounted) setApplications(toList(res));
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.response?.data?.detail || err.message || 'Failed to load applications.');
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const handleSendReport = async (appId) => {
    setSendingId(appId);
    try {
      const res = await applicationsApi.sendReportEmail(appId);
      addToast(res?.message || 'Application report sent to your registered email.', 'success');
    } catch (err) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.detail ||
        err?.message ||
        'Failed to send application report.';
      addToast(msg, 'error');
    } finally {
      setSendingId('');
    }
  };

  const handleDeleteApplication = async (row) => {
    const label = row.tracking_code ?? row.application_number ?? row.id;
    const confirmed = window.confirm(
      `Delete application ${label}?\n\nThis will permanently remove the application and its uploaded documents.`
    );
    if (!confirmed) return;

    setDeletingId(row.id);
    try {
      const res = await applicationsApi.deleteApplication(row.id);
      setApplications((prev) => prev.filter((item) => item.id !== row.id));
      addToast(res?.message || `Application ${label} deleted.`, 'success');
    } catch (err) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.detail ||
        (Array.isArray(err?.response?.data) ? err.response.data[0] : null) ||
        err?.message ||
        'Failed to delete application.';
      addToast(msg, 'error');
    } finally {
      setDeletingId('');
    }
  };

  const columns = [
    {
      header: 'Tracking ID',
      accessor: 'tracking_code',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-gov-navy">
          {row.tracking_code ?? row.application_number ?? row.id}
        </span>
      ),
    },
    {
      header: 'Scheme',
      accessor: 'scheme_name',
      render: (row) => row.scheme_name ?? row.scheme?.name ?? row.scheme_code ?? '—',
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => <StatusBadge status={row.status ?? 'DRAFT'} />,
    },
    {
      header: 'Submitted',
      accessor: 'submitted_at',
      render: (row) => (row.submitted_at ? formatDate(row.submitted_at) : 'Draft (Not submitted)'),
    },
    {
      header: 'Actions',
      key: 'actions',
      render: (row) => {
        const isProtected = PROTECTED_STATUSES.includes(row.status);
        return (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/student/timeline/${row.id}`}
              className="text-xs font-semibold text-gov-blue hover:underline"
            >
              View Timeline →
            </Link>
            <button
              type="button"
              onClick={() => handleSendReport(row.id)}
              disabled={sendingId === row.id || deletingId === row.id}
              className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Mail className="h-3.5 w-3.5" />
              {sendingId === row.id ? 'Sending...' : 'Email Report'}
            </button>
            <button
              type="button"
              onClick={() => handleDeleteApplication(row)}
              disabled={deletingId === row.id || isProtected}
              title={
                isProtected
                  ? 'Selected or active fellowship applications cannot be deleted'
                  : 'Delete this application'
              }
              className="inline-flex items-center gap-1 rounded border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {deletingId === row.id ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-gov-navy">Application Tracking</h1>
        <p className="text-sm text-slate-600">
          Monitor the real-time status of all your submitted and draft applications.
        </p>
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      <DataTable
        columns={columns}
        data={applications}
        loading={loading}
        searchPlaceholder="Search by tracking ID or scheme..."
        emptyTitle="No applications submitted yet"
      />
    </div>
  );
}