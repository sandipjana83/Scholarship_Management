
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  ArrowRight,
  ShieldCheck,
  FileSearch,
  CheckCircle2,
  BookOpen,
  Globe,
  GraduationCap,
  RefreshCw,
  Clock,
  FileCheck,
  Landmark,
} from 'lucide-react';

import PublicHeader from '../../components/layout/PublicHeader';
import DemoConfigNotice from '../../components/common/DemoConfigNotice';

import { schemesApi } from '../../api/schemesApi';
import { formatDate } from '../../utils/formatters';

export default function LandingPage() {
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch scholarship schemes from Django backend
  useEffect(() => {
    let isMounted = true;

    const fetchSchemes = async () => {
      try {
        setLoading(true);
        setError('');

        const data = await schemesApi.list();

        if (isMounted) {
          // Support both array and paginated DRF responses
          const schemeList = Array.isArray(data)
            ? data
            : data?.results || [];

          setSchemes(schemeList);
        }
      } catch (err) {
        console.error('Failed to fetch scholarship schemes:', err);

        if (isMounted) {
          setError(
            'Unable to load scholarship schemes. Please try again later.'
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchSchemes();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-gov-surface flex flex-col">

      {/* ================= HEADER ================= */}
      <PublicHeader />

      {/* ================= HERO SECTION ================= */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">

        <div className="absolute right-0 top-0 h-96 w-96 rounded-full bg-blue-50 blur-3xl opacity-70 pointer-events-none" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">

          <div className="max-w-4xl">

            {/* Government Portal Badge */}
            <div className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-gov-navy">

              <Landmark className="h-4 w-4" />

              Ministry of Tribal Affairs

              <span className="hidden sm:inline">
                · Centralized Digital Portal
              </span>

            </div>

            {/* Main Heading */}
            <h1 className="mt-6 font-heading text-3xl font-bold leading-tight tracking-tight text-gov-navy sm:text-5xl lg:text-6xl">

              AI-Powered Tribal Scholarship &amp; Fellowship Management System

            </h1>

            {/* Description */}
            <p className="mt-6 max-w-3xl text-base leading-8 text-slate-600 sm:text-lg">

              A transparent, end-to-end digital platform designed to simplify
              scholarship and fellowship applications for Scheduled Tribe
              students pursuing higher education in India and abroad.

              Experience intelligent document pre-screening, streamlined
              verification, and transparent application tracking.

            </p>

            {/* Action Buttons */}
            <div className="mt-9 flex flex-wrap gap-3">

              <Link
                to="/register"
                className="btn-primary inline-flex items-center gap-2 px-6 py-3"
              >
                <GraduationCap className="h-5 w-5" />

                Register as Student

                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/login"
                className="btn-secondary inline-flex items-center gap-2 px-6 py-3"
              >
                Student Sign In
              </Link>

              <Link
                to="/admin/login"
                className="btn-secondary inline-flex items-center gap-2 px-6 py-3"
              >
                <ShieldCheck className="h-5 w-5 text-gov-teal" />

                Official / Admin Login
              </Link>

            </div>

            {/* Trust Information */}
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-4 text-sm text-slate-500">

              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-gov-teal" />
                Secure Application Process
              </div>

              <div className="flex items-center gap-2">
                <FileCheck className="h-4 w-4 text-gov-teal" />
                Document Verification
              </div>

              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-gov-teal" />
                Application Tracking
              </div>

            </div>

          </div>

        </div>
      </section>

      {/* ================= MAIN CONTENT ================= */}
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-16 px-4 py-14 sm:px-6">

        {/* Demo Configuration Notice */}
        <DemoConfigNotice />

        {/* ================= SCHOLARSHIP SCHEMES ================= */}
        <section>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

            <div>

              <p className="text-sm font-semibold uppercase tracking-wider text-gov-teal">
                Opportunities
              </p>

              <h2 className="mt-2 font-heading text-2xl font-bold text-slate-900 sm:text-3xl">

                Featured Scholarship &amp; Fellowship Schemes

              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">

                Explore available scholarship and fellowship opportunities
                with configurable eligibility criteria, required documents,
                and application workflows.

              </p>

            </div>

          </div>

          {/* Loading State */}
          {loading && (

            <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16">

              <RefreshCw className="h-8 w-8 animate-spin text-gov-blue" />

              <p className="mt-4 text-sm font-medium text-slate-600">
                Loading scholarship schemes...
              </p>

            </div>

          )}

          {/* Error State */}
          {!loading && error && (

            <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-6 text-center">

              <p className="font-semibold text-red-700">
                Something went wrong!
              </p>

              <p className="mt-2 text-sm text-red-600">
                {error}
              </p>

              <button
                onClick={() => window.location.reload()}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                <RefreshCw className="h-4 w-4" />
                Retry
              </button>

            </div>

          )}

          {/* Empty State */}
          {!loading && !error && schemes.length === 0 && (

            <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">

              <GraduationCap className="mx-auto h-12 w-12 text-slate-400" />

              <h3 className="mt-4 text-lg font-semibold text-slate-800">
                No Scholarship Schemes Available
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Scholarship opportunities will appear here once published.
              </p>

            </div>

          )}

          {/* Scholarship Cards */}
          {!loading && !error && schemes.length > 0 && (

            <div className="mt-8 grid gap-6 md:grid-cols-2">

              {schemes.map((scheme) => (

                <div
                  key={scheme.id}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                >

                  <div>

                    {/* Scheme Header */}
                    <div className="flex items-center justify-between gap-3">

                      <span className="inline-flex items-center gap-2 rounded-md bg-gov-navy/10 px-3 py-1.5 text-xs font-bold text-gov-navy">

                        {scheme.code === 'NOS' ? (
                          <Globe className="h-4 w-4" />
                        ) : (
                          <BookOpen className="h-4 w-4" />
                        )}

                        {scheme.code}

                        <span>·</span>

                        {scheme.academic_year}

                      </span>

                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                        Demo Configuration
                      </span>

                    </div>

                    {/* Scheme Name */}
                    <h3 className="mt-5 font-heading text-xl font-bold text-slate-900 transition-colors group-hover:text-gov-blue">

                      {scheme.name}

                    </h3>

                    {/* Scheme Description */}
                    <p className="mt-3 text-sm leading-7 text-slate-600">

                      {scheme.summary || 'Explore the eligibility criteria and application details for this scholarship scheme.'}

                    </p>

                    {/* Scheme Information */}
                    <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5">

                      <div>
                        <p className="text-xs text-slate-500">
                          Application Deadline
                        </p>

                        <p className="mt-1 text-sm font-semibold text-slate-900">
                          {scheme.deadline
                            ? formatDate(scheme.deadline)
                            : 'Not announced'}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Required Documents
                        </p>

                        <p className="mt-1 text-sm font-semibold text-slate-900">
                          {scheme.required_documents?.length || 0} Documents
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Eligibility Rules
                        </p>

                        <p className="mt-1 text-sm font-semibold text-slate-900">
                          {scheme.rules?.length || 0} Rules
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Academic Year
                        </p>

                        <p className="mt-1 text-sm font-semibold text-slate-900">
                          {scheme.academic_year || 'N/A'}
                        </p>
                      </div>

                    </div>

                  </div>

                  {/* Scheme Action */}
                  <div className="mt-6 border-t border-slate-100 pt-5">

                    <Link
                      to="/login"
                      className="inline-flex items-center gap-2 text-sm font-semibold text-gov-blue transition-all hover:gap-3 hover:underline"
                    >

                      Sign in to view eligibility &amp; apply

                      <ArrowRight className="h-4 w-4" />

                    </Link>

                  </div>

                </div>

              ))}

            </div>

          )}

        </section>

        {/* ================= PLATFORM FEATURES ================= */}
        <section>

          <div className="mx-auto mb-10 max-w-2xl text-center">

            <p className="text-sm font-semibold uppercase tracking-wider text-gov-teal">
              Platform Capabilities
            </p>

            <h2 className="mt-2 font-heading text-2xl font-bold text-slate-900 sm:text-3xl">

              Smarter Scholarship Management

            </h2>

            <p className="mt-3 text-sm leading-7 text-slate-600">

              Technology-driven application processing with transparency,
              accountability, and human supervision at every stage.

            </p>

          </div>

          <div className="grid gap-6 md:grid-cols-3">

            {/* Feature 1 */}
            <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm transition-shadow hover:shadow-md">

              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50">

                <FileSearch className="h-6 w-6 text-gov-blue" />

              </div>

              <h3 className="mt-5 font-heading text-lg font-bold text-slate-900">

                AI Document Pre-Screening

              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-600">

                OCR technology extracts important information from uploaded
                documents and flags potentially blurry scans or missing
                information for further review.

              </p>

            </div>

            {/* Feature 2 */}
            <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm transition-shadow hover:shadow-md">

              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-teal-50">

                <ShieldCheck className="h-6 w-6 text-gov-teal" />

              </div>

              <h3 className="mt-5 font-heading text-lg font-bold text-slate-900">

                Human-in-the-Loop Verification

              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-600">

                AI-generated results are advisory. Authorized verification
                officers and selection committee members retain control
                over final verification and selection decisions.

              </p>

            </div>

            {/* Feature 3 */}
            <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm transition-shadow hover:shadow-md">

              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-indigo-50">

                <CheckCircle2 className="h-6 w-6 text-gov-navy" />

              </div>

              <h3 className="mt-5 font-heading text-lg font-bold text-slate-900">

                End-to-End Accountability

              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-600">

                Students can track application progress from submission
                through verification and disbursement, while official
                actions can be recorded in audit logs.

              </p>

            </div>

          </div>

        </section>

        {/* ================= CALL TO ACTION ================= */}
        <section className="overflow-hidden rounded-2xl bg-gov-navy px-6 py-12 text-center sm:px-12">

          <GraduationCap className="mx-auto h-12 w-12 text-white" />

          <h2 className="mt-5 font-heading text-2xl font-bold text-white sm:text-3xl">

            Your Educational Journey Deserves Support

          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-blue-100">

            Register on the platform to explore scholarship opportunities
            and manage your fellowship application journey.

          </p>

          <Link
            to="/register"
            className="mt-7 inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-bold text-gov-navy transition-colors hover:bg-blue-50"
          >

            Get Started

            <ArrowRight className="h-4 w-4" />

          </Link>

        </section>

      </main>

      {/* ================= FOOTER ================= */}
      <footer className="border-t border-slate-200 bg-white">

        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-7 text-center sm:flex-row sm:px-6 sm:text-left">

          <div>

            <p className="font-heading text-sm font-bold text-gov-navy">

              AI-Powered Tribal Scholarship &amp; Fellowship Management System

            </p>

            <p className="mt-1 text-xs text-slate-500">

              Academic Demonstration Project · B.Tech Computer Science

            </p>

          </div>

          <p className="text-xs text-slate-500">

            © {new Date().getFullYear()} Scholarship Management Portal.

          </p>

        </div>

      </footer>

    </div>
  );
}
