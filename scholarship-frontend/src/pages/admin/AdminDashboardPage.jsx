import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Files, CheckCircle2, AlertTriangle, GraduationCap } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { analyticsApi } from '../../api/analyticsApi';
import { applicationsApi } from '../../api/applicationsApi';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AlertBanner from '../../components/common/AlertBanner';
import { ROLE_LABELS } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';

const toList = (res) => (Array.isArray(res) ? res : res?.results ?? []);

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [recentApps, setRecentApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError('');

    Promise.all([analyticsApi.getOverview(), applicationsApi.list()])
      .then(([ov, appsRes]) => {
        if (!isMounted) return;
        setOverview(ov ?? {});
        setRecentApps(toList(appsRes).slice(0, 5));
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.response?.data?.detail || err.message || 'Failed to load dashboard data.');
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading administration dashboard..." />;

  const totals = {
    applications: overview?.totals?.applications ?? overview?.total_applications ?? 0,
    verified: overview?.totals?.verified ?? overview?.verified_count ?? overview?.selected_count ?? 0,
    openDeficiencies: overview?.totals?.openDeficiencies ?? overview?.open_deficiencies ?? 0,
    activeFellowships: overview?.totals?.activeFellowships ?? overview?.active_fellowships ?? 0,
  };

  const byScheme = overview?.byScheme ?? overview?.by_scheme ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gov-navy">Administration Dashboard</h1>
          <p className="text-sm text-slate-600">
            Signed in as <strong>{user?.full_name || 'Administrator'}</strong> (
            {ROLE_LABELS[user?.role] || user?.role || 'Official'})
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/document-verification" className="btn-secondary text-xs">
            Scrutiny Queue
          </Link>
          <Link to="/admin/analytics" className="btn-primary text-xs">
            Full Analytics
          </Link>
        </div>
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Applications"
          value={totals.applications}
          subtitle="NFST & NOS combined"
          icon={Files}
          accent="navy"
        />
        <StatCard
          title="Verified / Selected"
          value={totals.verified}
          subtitle="Officer-approved"
          icon={CheckCircle2}
          accent="teal"
        />
        <StatCard
          title="Open Deficiencies"
          value={totals.openDeficiencies}
          subtitle="Awaiting student/officer"
          icon={AlertTriangle}
          accent="amber"
        />
        <StatCard
          title="Active Fellowships"
          value={totals.activeFellowships}
          subtitle="Post-selection scholars"
          icon={GraduationCap}
          accent="blue"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="font-heading text-base font-bold text-slate-900">Applications by Scheme</h2>
          <p className="text-xs text-slate-500">Submitted vs. Selected count across configured schemes</p>
          <div className="mt-4 h-64">
            {byScheme.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No scheme statistics available yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byScheme}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="applications" name="Applications" fill="#0F2A4A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="selected" name="Selected" fill="#0F766E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-slate-900">Recent Applications</h2>
            <Link to="/admin/applications" className="text-xs font-semibold text-gov-blue hover:underline">
              Manage all →
            </Link>
          </div>
          {recentApps.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No applications submitted yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-200">
              {recentApps.map((app) => {
                const studentName =
                  app.student_name ?? app.student?.full_name ?? app.student?.user?.full_name ?? 'Applicant';
                const tracking = app.tracking_code ?? app.application_number ?? app.id;
                const region = app.state ?? app.domicile_state ?? app.scheme_code ?? '';

                return (
                  <div key={app.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-medium text-slate-900">{studentName}</p>
                      <p className="font-mono text-xs text-slate-500">
                        {tracking}
                        {region ? ` · ${region}` : ''} ·{' '}
                        {app.submitted_at ? formatDate(app.submitted_at) : 'Draft'}
                      </p>
                    </div>
                    <StatusBadge status={app.status ?? 'DRAFT'} />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}