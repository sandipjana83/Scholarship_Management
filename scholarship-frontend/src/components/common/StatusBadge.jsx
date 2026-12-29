import React from 'react';
import { STATUS_META } from '../../utils/constants';

export default function StatusBadge({ status }) {
  const meta = STATUS_META[status] || {
    label: status || 'Unknown',
    style: 'bg-slate-100 text-slate-700 border-slate-300',
  };

  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${meta.style}`}>
      {meta.label}
    </span>
  );
}
