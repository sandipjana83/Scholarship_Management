import React from 'react';

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'navy' }) {
  const accentMap = {
    navy: 'text-gov-navy bg-slate-100',
    blue: 'text-blue-800 bg-blue-50',
    teal: 'text-teal-800 bg-teal-50',
    amber: 'text-amber-800 bg-amber-50',
  };

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
          <p className="mt-2 font-heading text-2xl font-bold text-slate-900">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`rounded-md p-2.5 ${accentMap[accent] || accentMap.navy}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
