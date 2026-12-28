import React from 'react';

export const ModuleSkeleton: React.FC = () => (
  <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-pulse">
    <div className="space-y-2">
      <div className="h-7 w-48 rounded-lg bg-[var(--surface-muted)]" />
      <div className="h-4 w-72 rounded-md bg-[var(--surface-muted)]" />
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="surface-card p-5 space-y-3">
          <div className="h-3 w-24 rounded bg-[var(--surface-muted)]" />
          <div className="h-7 w-32 rounded bg-[var(--surface-muted)]" />
          <div className="h-3 w-20 rounded bg-[var(--surface-muted)]" />
        </div>
      ))}
    </div>

    <div className="surface-card p-6 space-y-4">
      <div className="h-5 w-40 rounded bg-[var(--surface-muted)]" />
      <div className="space-y-2.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-10 w-full rounded-lg bg-[var(--surface-muted)]" />
        ))}
      </div>
    </div>
  </div>
);
