import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading records...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-600" role="status" aria-live="polite">
      <Loader2 className="h-7 w-7 animate-spin text-gov-navy" />
      <p className="mt-3 text-sm font-medium">{label}</p>
    </div>
  );
}
