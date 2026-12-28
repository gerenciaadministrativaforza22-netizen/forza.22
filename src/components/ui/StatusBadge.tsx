import React from 'react';
import { PaymentStatus } from '../../types';

interface StatusBadgeProps {
  status: PaymentStatus;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  let cls = 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/50';
  let dot = 'bg-amber-500';
  let label: string = status;

  if (status === PaymentStatus.APPROVED || status === PaymentStatus.PAID) {
    cls = 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/50';
    dot = 'bg-emerald-500';
  } else if (status === PaymentStatus.OVERDUE || status === PaymentStatus.REJECTED) {
    cls = 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/50';
    dot = 'bg-rose-500';
    label = status === PaymentStatus.REJECTED ? 'Devuelto' : status;
  }

  return (
    <span className={`status-pill ${cls} ${className}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
};
