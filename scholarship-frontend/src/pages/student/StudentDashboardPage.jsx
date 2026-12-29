import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  FileText,
  AlertTriangle,
  Bell,
  Award,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';

import { applicationsApi } from '../../api/applicationsApi';
import { scrutinyApi } from '../../api/scrutinyApi';
import { notificationsApi } from '../../api/notificationsApi';
import { schemesApi } from '../../api/schemesApi';

import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import AlertBanner from '../../components/common/AlertBanner';
import LoadingSpinner from '../../components/common/LoadingSpinner';

import { formatDate } from '../../utils/formatters';

// Normalize Django REST Framework responses
const normalizeList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.results)) return response.results;
  return [];
};

export default function StudentDashboardPage() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [applications, setApplications] = useState([]);
  const [deficiencies, setDeficiencies] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [activeSchemes, setActiveSchemes] = useState([]);

  const fetchDashboardData = useCallback(async () => {
    if (!user?.id) return;

    setLoading(true);
    setError('');

    try {
      // Fetch dashboard information independently
      const results = await Promise.allSettled([
        applicationsApi.list({ student_id: user.id }),
        scrutinyApi.listDeficiencies(user.id),
        notificationsApi.list(user.id),
        schemesApi.list(),
      ]);

      const [appsResult, defsResult, notifsResult, schemesResult] = results;

      const failedRequests = results.filter(
        (result) => result.status === 'rejected'
      );

      if (appsResult.status === 'fulfilled') {
        setApplications(normalizeList(appsResult.value));
      }

      if (defsResult.status === 'fulfilled') {
        setDeficiencies(normalizeList(defsResult.value));
      }

      if (notifsResult.status === 'fulfilled') {
        setNotifications(normalizeList(notifsResult.value));
      }

      if (schemesResult.status === 'fulfilled') {
        const schemes = normalizeList(schemesResult.value);
        setActiveSchemes(schemes.filter((scheme) => scheme.is_active));
      }

      if (failedRequests.length > 0) {
        setError(
          'Some dashboard information could not be loaded. Please refresh.'
        );
      }
    } catch (err) {
      console.error('Dashboard error:', err);
      setError('Unable to load dashboard information.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  if (loading) {
    return <LoadingSpinner label="Loading student dashboard..." />;
  }

  const openDeficiencies = deficiencies.filter(
    (item) => item.status === 'OPEN'
  );

  const unreadNotifications = notifications.filter(
    (item) => !item.is_read
  );

  const recentNotifications = [...notifications]
    .sort(
      (a, b) =>
        new Date(b.created_at || 0) - new Date(a.created_at || 0)
    )
    .slice(0, 5);

  const recentApplications = [...applications]
    .sort(
      (a, b) =>
        new Date(b.updated_at || 0) - new Date(a.updated_at || 0)
    )
    .slice(0, 5);

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h1 className="font-heading text-2xl font-bold text-gov-navy">
            Welcome, {user?.full_name || 'Student'}
          </h1>

          <p className="text-sm text-slate-600">
            Track your scholarship applications, uploaded documents, and scrutiny updates.
          </p>
        </div>

        <div className="flex gap-2">

          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="btn-secondary"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>

          <Link to="/student/schemes" className="btn-primary">
            <Award className="h-4 w-4" />
            Explore Schemes
          </Link>

        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm text-amber-800">{error}</p>
        </div>
      )}

      {/* Deficiency Alert */}
      {openDeficiencies.length > 0 && (
        <AlertBanner
          variant="warning"
          title="Action Required: Open Document Deficiency"
        >
          You have {openDeficiencies.length} open deficiency notice(s)
          requiring your attention.{' '}

          <Link
            to="/student/deficiencies"
            className="font-semibold underline"
          >
            Respond now
          </Link>
        </AlertBanner>
      )}

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

        <StatCard
          title="My Applications"
          value={applications.length}
          subtitle="Submitted & drafts"
          icon={FileText}
          accent="navy"
        />

        <StatCard
          title="Open Deficiencies"
          value={openDeficiencies.length}
          subtitle="Requires attention"
          icon={AlertTriangle}
          accent="amber"
        />

        <StatCard
          title="Unread Alerts"
          value={unreadNotifications.length}
          subtitle="Portal notifications"
          icon={Bell}
          accent="blue"
        />

        <StatCard
          title="Active Schemes"
          value={activeSchemes.length}
          subtitle="Currently available"
          icon={Award}
          accent="teal"
        />

      </div>

      {/* Recent Applications */}
      <div className="card">

        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">

          <h2 className="font-heading text-base font-bold text-slate-900">
            Recent Applications
          </h2>

          <Link
            to="/student/tracking"
            className="text-xs font-semibold text-gov-blue hover:underline"
          >
            View all tracking →
          </Link>

        </div>

        {recentApplications.length === 0 ? (

          <div className="p-6 text-sm text-slate-600">
            You have not started any scholarship applications yet.{' '}

            <Link
              to="/student/schemes"
              className="font-semibold text-gov-blue hover:underline"
            >
              Browse available schemes
            </Link>.
          </div>

        ) : (

          <div className="divide-y divide-slate-200">

            {recentApplications.map((app) => (

              <div
                key={app.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >

                <div>

                  <div className="flex items-center gap-2">

                    <span className="font-mono text-xs font-semibold text-gov-navy">
                      {app.tracking_code}
                    </span>

                    <StatusBadge status={app.status} />

                  </div>

                  <p className="mt-1 font-medium text-slate-900">
                    {app.scheme_name}
                  </p>

                  <p className="text-xs text-slate-500">
                    Last updated: {formatDate(app.updated_at)}
                  </p>

                </div>

                <Link
                  to={`/student/timeline/${app.id}`}
                  className="btn-secondary text-xs"
                >
                  Timeline
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>

              </div>

            ))}

          </div>

        )}

      </div>

      {/* Recent Notifications */}
      <div className="card">

        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">

          <h2 className="font-heading text-base font-bold text-slate-900">
            Recent Notifications
          </h2>

          <Link
            to="/student/notifications"
            className="text-xs font-semibold text-gov-blue hover:underline"
          >
            View all →
          </Link>

        </div>

        {recentNotifications.length === 0 ? (

          <div className="p-6 text-sm text-slate-500">
            No notifications available.
          </div>

        ) : (

          <div className="divide-y divide-slate-200">

            {recentNotifications.map((notification) => (

              <div
                key={notification.id}
                className="flex items-start gap-3 px-5 py-4"
              >

                <div className="mt-1">
                  {notification.is_read ? (
                    <CheckCircle2 className="h-5 w-5 text-slate-400" />
                  ) : (
                    <Bell className="h-5 w-5 text-blue-600" />
                  )}
                </div>

                <div className="flex-1">

                  <p className="text-sm font-semibold text-slate-800">
                    {notification.title || 'Portal Notification'}
                  </p>

                  <p className="mt-1 text-sm text-slate-600">
                    {notification.message}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {formatDate(notification.created_at)}
                  </p>

                </div>

                {!notification.is_read && (
                  <span className="h-2 w-2 rounded-full bg-blue-600" />
                )}

              </div>

            ))}

          </div>

        )}

      </div>

    </div>
  );
}