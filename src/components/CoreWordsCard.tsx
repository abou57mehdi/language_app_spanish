'use client';

import Link from 'next/link';
import { Check } from 'lucide-react';
import { useVocab } from '@/components/VocabProvider';
import { CORE_DAILY_GOAL, coreItemsToday } from '@/lib/core';

/** The way into the daily words, with today's progress. */
export function CoreWordsCard() {
  const { items } = useVocab();
  const count = Math.min(coreItemsToday(items).length, CORE_DAILY_GOAL);
  const done = count === CORE_DAILY_GOAL;

  return (
    <section className="card-3d px-5 py-4 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-black">Daily words</h2>
        <p className="text-sm text-[var(--muted)]">
          {done ? 'Done for today' : `${count} of ${CORE_DAILY_GOAL} new words today`}
        </p>
        <Link
          href="/words/topic"
          className="inline-block pt-1 text-xs font-bold text-[var(--accent-text)] underline"
        >
          Words on a topic
        </Link>
      </div>
      {done ? (
        <Link href="/words" aria-label="See today's words" className="btn-secondary shrink-0">
          <Check className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : (
        <Link href="/words" className="btn-primary shrink-0">
          {count > 0 ? 'Continue' : 'Start'}
        </Link>
      )}
    </section>
  );
}
