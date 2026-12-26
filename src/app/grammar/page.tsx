'use client';

import Link from 'next/link';
import { Check, CloudOff, Play, RotateCcw } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useGrammarProgress } from '@/components/useGrammarProgress';
import { useVocab } from '@/components/VocabProvider';
import { getLessonStatus } from '@/lib/grammar';
import { GRAMMAR_LESSONS, UPCOMING_LESSONS } from '@/lib/grammar-lessons';

const OFFSETS = ['ml-0', 'ml-8', 'ml-14', 'ml-8'];

export default function GrammarPage() {
  const { userId } = useVocab();
  const { stateMap, ready, syncFailed } = useGrammarProgress(userId);

  const lessons = GRAMMAR_LESSONS.map((lesson) => ({
    lesson,
    status: getLessonStatus(stateMap.get(lesson.id)),
  }));
  const learnedCount = lessons.filter((l) => l.status !== 'new').length;
  // Reviews come first, then the next new lesson.
  const suggested =
    lessons.find((l) => l.status === 'due') ?? lessons.find((l) => l.status === 'new');

  return (
    <AppShell hideSessionBar>
      <section className="card-3d p-5 space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="text-lg font-black">Grammar</h1>
          <span className="text-xs font-bold text-[var(--muted)]">
            {ready ? `${learnedCount} of ${lessons.length} lessons` : ' '}
          </span>
        </div>
        <div
          className="progress-3d"
          role="progressbar"
          aria-label="Lessons completed"
          aria-valuemin={0}
          aria-valuemax={lessons.length}
          aria-valuenow={learnedCount}
        >
          <div
            className="progress-3d-fill"
            style={{ width: `${(learnedCount / lessons.length) * 100}%` }}
          />
        </div>
        {ready &&
          (suggested ? (
            <Link href={`/grammar/${suggested.lesson.id}`} className="btn-primary w-full">
              {suggested.status === 'due' ? 'Review' : learnedCount ? 'Next' : 'Start'}:{' '}
              {suggested.lesson.title}
            </Link>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              Nothing to review right now. Tap any lesson to practise it again.
            </p>
          ))}
      </section>

      {syncFailed && (
        <p className="flex items-center gap-2 px-1 text-xs font-semibold text-[var(--muted)]">
          <CloudOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          Grammar progress is saved on this device only for now.
        </p>
      )}

      <ol className="space-y-5 py-3">
        {lessons.map(({ lesson, status }, index) => {
          const isSuggested = ready && suggested?.lesson.id === lesson.id;
          const tone =
            status === 'due'
              ? 'lesson-node-due'
              : status === 'done' || isSuggested
                ? 'lesson-node-on'
                : '';
          const Icon = status === 'done' ? Check : status === 'due' ? RotateCcw : Play;
          return (
            <li key={lesson.id} className={OFFSETS[index % OFFSETS.length]}>
              <Link href={`/grammar/${lesson.id}`} className="group flex items-center gap-4">
                <span className={`lesson-node ${tone}`}>
                  <Icon className="h-7 w-7" strokeWidth={3} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block font-black leading-tight">{lesson.title}</span>
                  <span className="block text-sm text-[var(--muted)]">{lesson.subtitle}</span>
                  {status !== 'new' && (
                    <span className="block text-xs font-extrabold text-[var(--accent-text)]">
                      {status === 'due' ? 'Time to review' : 'Done'}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>

      <p className="px-1 text-xs text-[var(--muted)]">
        <strong>Coming later:</strong> {UPCOMING_LESSONS.join(' · ')}
      </p>
    </AppShell>
  );
}
