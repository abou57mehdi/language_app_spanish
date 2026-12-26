import React from 'react';
import Link from 'next/link';

/** Stays at the bottom of the screen on phones, right under the card on desktop. */
export function ActionBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 mt-auto flex gap-2 bg-[var(--bg)] pt-1 pb-[max(1rem,env(safe-area-inset-bottom))] md:static md:mt-0">
      {children}
    </div>
  );
}

export function TopBar({
  label,
  value,
  max,
  exitHref,
}: {
  label: string;
  value: number;
  max: number;
  exitHref: string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-[var(--muted)]">
        <span className="font-bold">{label}</span>
        <span className="flex items-center gap-4">
          <span className="font-bold">
            {value} / {max}
          </span>
          <Link href={exitHref} className="py-1 underline hover:text-[var(--text)]">
            Exit
          </Link>
        </span>
      </div>
      <div
        className="progress-3d"
        role="progressbar"
        aria-label="Progress"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
      >
        <div className="progress-3d-fill" style={{ width: `${(value / max) * 100}%` }} />
      </div>
    </div>
  );
}
