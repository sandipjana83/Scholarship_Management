import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight, Calendar, RefreshCw } from 'lucide-react';

import { schemesApi } from '../../api/schemesApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import DemoConfigNotice from '../../components/common/DemoConfigNotice';
import { formatDate } from '../../utils/formatters';

export default function SchemesListPage() {
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const fetchSchemes = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await schemesApi.list();

      // Handle both normal and paginated Django REST Framework responses
      const data = Array.isArray(response)
        ? response
        : response?.results || [];

      setSchemes(data);
    } catch (err) {
      console.error('Failed to load schemes:', err);
      setError(
        err.response?.data?.detail ||
        'Unable to load scholarship schemes. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchemes();
  }, []);

  const filtered = schemes.filter((scheme) => {
    const name = scheme.name?.toLowerCase() || '';
    const code = scheme.code?.toLowerCase() || '';
    const searchTerm = search.toLowerCase();

    return (
      scheme.is_active &&
      (name.includes(searchTerm) || code.includes(searchTerm))
    );
  });

  if (loading) {
    return <LoadingSpinner label="Loading scholarship schemes..." />;
  }

  return (
    <div className="space-y-6">

      {/* Header and Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gov-navy">
            Available Scholarship Schemes
          </h1>

          <p className="text-sm text-slate-600">
            Compare active NFST and NOS schemes, eligibility rules, and required documents.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search NFST, NOS..."
            className="input-field pl-9"
          />
        </div>
      </div>

      <DemoConfigNotice />

      {/* API Error */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>

          <button
            onClick={fetchSchemes}
            className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-red-700 hover:text-red-900"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
        </div>
      )}

      {/* Scholarship Cards */}
      {!error && (
        <>
          <div className="grid gap-5 md:grid-cols-2">

            {filtered.map((scheme) => (
              <div
                key={scheme.id}
                className="card flex flex-col justify-between p-6"
              >
                <div>
                  {/* Scheme Code and Deadline */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-gov-navy px-2.5 py-0.5 text-xs font-bold text-white">
                      {scheme.code}
                    </span>

                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Calendar className="h-3.5 w-3.5" />
                      Due {scheme.deadline ? formatDate(scheme.deadline) : 'Not specified'}
                    </span>
                  </div>

                  {/* Scheme Information */}
                  <h2 className="mt-3 font-heading text-lg font-bold text-slate-900">
                    {scheme.name}
                  </h2>

                  <p className="mt-2 text-sm text-slate-600">
                    {scheme.summary || 'No description available.'}
                  </p>

                  {/* Scheme Statistics */}
                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center text-xs">

                    <div>
                      <p className="text-slate-500">Cycle</p>
                      <p className="font-semibold text-slate-900">
                        {scheme.academic_year || 'N/A'}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500">Rules</p>
                      <p className="font-semibold text-slate-900">
                        {scheme.rules?.length || 0}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500">Documents</p>
                      <p className="font-semibold text-slate-900">
                        {scheme.required_documents?.length || 0}
                      </p>
                    </div>

                  </div>
                </div>

                {/* Actions */}
                <div className="mt-5 flex items-center gap-3">

                  <Link
                    to={`/student/schemes/${scheme.id}`}
                    className="btn-secondary flex-1"
                  >
                    View Details
                  </Link>

                  <Link
                    to={`/student/apply/${scheme.id}`}
                    className="btn-primary flex-1"
                  >
                    Apply Now
                    <ArrowRight className="h-4 w-4" />
                  </Link>

                </div>
              </div>
            ))}

          </div>

          {/* Empty State */}
          {filtered.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <Search className="mx-auto h-10 w-10 text-slate-400" />

              <h3 className="mt-3 font-semibold text-slate-800">
                No scholarship schemes found
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Try searching with another scheme name or code.
              </p>
            </div>
          )}
        </>
      )}

    </div>
  );
}