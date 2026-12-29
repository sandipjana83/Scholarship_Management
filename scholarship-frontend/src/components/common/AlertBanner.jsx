import React from 'react';
import { AlertTriangle, Info, ShieldAlert, CheckCircle2 } from 'lucide-react';

const STYLES = {
  info: { wrap: 'border-blue-200 bg-blue-50 text-blue-900', Icon: Info },
  warning: { wrap: 'border-amber-300 bg-amber-50 text-amber-950', Icon: AlertTriangle },
  error: { wrap: 'border-red-200 bg-red-50 text-red-900', Icon: ShieldAlert },
  success: { wrap: 'border-emerald-200 bg-emerald-50 text-emerald-900', Icon: CheckCircle2 },
};

export default function AlertBanner({ variant = 'info', title, children, className = '' }) {
  const { wrap, Icon } = STYLES[variant] || STYLES.info;
  return (
    <div className={`flex gap-3 rounded-md border px-4 py-3 text-sm ${wrap} ${className}`} role="alert">
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className="leading-relaxed">{children}</div>
      </div>
    </div>
  );
}
