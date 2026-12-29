import React, { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { applicationsApi } from '../../api/applicationsApi';
import { selectionApi } from '../../api/selectionApi';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AlertBanner from '../../components/common/AlertBanner';

export default function SelectionManagementPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [apps, setApps] = useState([]);
  const [scores, setScores] = useState({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const list = await applicationsApi.list();
    setApps(list);
    const map = {};
    list.forEach((a) => {
      map[a.id] = a.merit_score ?? a.form_data?.pg_percentage ?? 75;
    });
    setScores(map);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const decide = async (appId, final_status) => {
    await selectionApi.updateSelection(appId, { merit_score: scores[appId] || 0, final_status }, user);
    addToast(`Selection committee decision recorded: ${final_status}`, 'success');
    load();
  };

  if (loading) return <LoadingSpinner label="Loading selection candidates..." />;

  const eligiblePool = apps.filter((a) => ['VERIFIED', 'SELECTED', 'WAITLISTED', 'REJECTED'].includes(a.status));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-gov-navy">Selection Management</h1>
        <p className="text-sm text-slate-600">Only officer-verified applications appear in the Selection Committee merit workspace.</p>
      </div>

      <AlertBanner variant="info" title="Committee Authority">
        Final scholarship selection, waitlisting, and merit ranking are strictly executed by authorized Selection Committee members.
      </AlertBanner>

      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-4 py-3">Tracking ID</th>
              <th className="px-4 py-3">Applicant</th>
              <th className="px-4 py-3">Scheme</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Merit Score</th>
              <th className="px-4 py-3">Committee Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {eligiblePool.map((app) => (
              <tr key={app.id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-gov-navy">{app.tracking_code}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{app.student_name}</td>
                <td className="px-4 py-3">{app.scheme_code}</td>
                <td className="px-4 py-3"><StatusBadge status={app.status} /></td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    step="0.1"
                    value={scores[app.id] ?? ''}
                    onChange={(e) => setScores((p) => ({ ...p, [app.id]: e.target.value }))}
                    className="input-field w-24 py-1 text-xs"
                    aria-label={`Merit score for ${app.student_name}`}
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => decide(app.id, 'SELECTED')} className="btn-teal px-2.5 py-1 text-xs">
                      <Trophy className="h-3.5 w-3.5" /> Select
                    </button>
                    <button type="button" onClick={() => decide(app.id, 'WAITLISTED')} className="btn-secondary px-2.5 py-1 text-xs">
                      Waitlist
                    </button>
                    <button type="button" onClick={() => decide(app.id, 'REJECTED')} className="btn-danger px-2.5 py-1 text-xs">
                      Reject
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
