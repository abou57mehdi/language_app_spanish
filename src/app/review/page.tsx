'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeftRight,
  CheckCircle2,
  Eye,
  Play,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useVocab } from '@/components/VocabProvider';
import { applySm2, isDue, sortReviewQueue } from '@/lib/sm2';
import { buildBlankPrompt, isAnswerCorrect } from '@/lib/text';
import { speakSpanish } from '@/lib/speech';
import type { ReviewRating, VocabItem } from '@/types/vocab';

type ReviewScope = 'due' | 'episode' | 'show' | 'quiz';
type ReviewMode = 'mixed' | 'flashcard' | 'cloze';

interface SessionCard {
  item: VocabItem;
  mode: 'flashcard' | 'cloze';
  blankPrompt?: string;
}

/** Speaks the Spanish side with the device voice; a no-op where unsupported. */
function SpeakButton({ text }: { text: string }) {
  return (
    <button
      type="button"
      onClick={() => speakSpanish(text)}
      aria-label="Speak in Spanish"
      title="Speak"
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
    >
      <Volume2 className="h-4 w-4" />
    </button>
  );
}

export default function ReviewPage() {
  return (
    <Suspense
      fallback={
        <AppShell hideSessionBar>
          <div className="py-12 text-center text-sm text-[var(--muted)]">
            Loading review…
          </div>
        </AppShell>
      }
    >
      <ReviewContent />
    </Suspense>
  );
}

function ReviewContent() {
  const searchParams = useSearchParams();
  const {
    shows,
    episodes,
    items,
    reviewStateMap,
    settings,
    recordReview,
    updateSettings,
  } = useVocab();

  const initialScope = (searchParams.get('scope') as ReviewScope) || 'due';
  const initialShowId = searchParams.get('showId') || '';
  const initialEpisodeId = searchParams.get('episodeId') || '';

  const [scope, setScope] = useState<ReviewScope>(initialScope);
  const [selectedShowId, setSelectedShowId] = useState<string>(initialShowId);
  const [selectedEpisodeId, setSelectedEpisodeId] =
    useState<string>(initialEpisodeId);
  const [mode, setMode] = useState<ReviewMode>('mixed');

  const [queue, setQueue] = useState<SessionCard[] | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [clozeInput, setClozeInput] = useState('');
  const [clozeFeedback, setClozeFeedback] = useState<{
    submitted: boolean;
    correct: boolean;
    revealed: boolean;
  } | null>(null);

  const [stats, setStats] = useState<{
    reviewed: number;
    correct: number;
    earliestNextDue: string | null;
  }>({ reviewed: 0, correct: 0, earliestNextDue: null });

  const [busy, setBusy] = useState(false);

  const effectiveShowId =
    selectedShowId || settings?.current_show_id || shows[0]?.id || '';
  const effectiveEpisodeId =
    selectedEpisodeId || settings?.current_episode_id || episodes[0]?.id || '';

  const candidateItems = useMemo(() => {
    const now = new Date();
    let pool: VocabItem[] = [];

    if (scope === 'due') {
      pool = items.filter((item) => isDue(reviewStateMap.get(item.id), now));
    } else if (scope === 'show') {
      const showEps = new Set(
        episodes.filter((e) => e.show_id === effectiveShowId).map((e) => e.id),
      );
      pool = items.filter(
        (item) =>
          (item.show_id === effectiveShowId ||
            item.episodes_seen.some((epId) => showEps.has(epId))) &&
          isDue(reviewStateMap.get(item.id), now),
      );
    } else if (scope === 'episode') {
      pool = items.filter(
        (item) =>
          (item.episode_id === effectiveEpisodeId ||
            item.episodes_seen.includes(effectiveEpisodeId)) &&
          isDue(reviewStateMap.get(item.id), now),
      );
    } else {
      // quiz: all items in episode regardless of due_at
      pool = items.filter(
        (item) =>
          item.episode_id === effectiveEpisodeId ||
          item.episodes_seen.includes(effectiveEpisodeId),
      );
    }

    return sortReviewQueue(pool, reviewStateMap, now);
  }, [
    effectiveEpisodeId,
    effectiveShowId,
    episodes,
    items,
    reviewStateMap,
    scope,
  ]);

  const buildSession = () => {
    const cards: SessionCard[] = [];
    for (const item of candidateItems) {
      const canCloze =
        item.type !== 'sentence' && Boolean(item.context_sentence.trim());
      const blank = canCloze
        ? buildBlankPrompt(item.context_sentence, item.text)
        : { masked: '', matched: false };

      if (mode === 'cloze') {
        if (blank.matched) {
          cards.push({ item, mode: 'cloze', blankPrompt: blank.masked });
        } else {
          cards.push({ item, mode: 'flashcard' });
        }
      } else if (mode === 'mixed' && blank.matched) {
        cards.push({ item, mode: 'cloze', blankPrompt: blank.masked });
      } else {
        cards.push({ item, mode: 'flashcard' });
      }
    }

    setQueue(cards);
    setFlipped(false);
    setClozeInput('');
    setClozeFeedback(null);
    setStats({ reviewed: 0, correct: 0, earliestNextDue: null });
  };

  const currentCard = queue && queue.length > 0 ? queue[0] : null;
  const reverseDirection = settings?.review_direction === 'en_es';
  const accentSensitive = settings?.accent_sensitive ?? false;

  const handleRate = async (rating: ReviewRating) => {
    if (!currentCard || busy) return;
    setBusy(true);
    try {
      const updatedState = await recordReview(currentCard.item.id, rating);

      setStats((prev) => {
        const nextEarliest =
          !prev.earliestNextDue ||
          new Date(updatedState.due_at).getTime() <
            new Date(prev.earliestNextDue).getTime()
            ? updatedState.due_at
            : prev.earliestNextDue;
        return {
          reviewed: prev.reviewed + 1,
          correct: prev.correct + (rating === 'again' ? 0 : 1),
          earliestNextDue: nextEarliest,
        };
      });

      setQueue((prev) => {
        if (!prev) return null;
        const [head, ...rest] = prev;
        if (rating === 'again') {
          const insertAt = Math.min(2, rest.length);
          const nextQueue = [...rest];
          nextQueue.splice(insertAt, 0, head);
          return nextQueue;
        }
        return rest;
      });
      setFlipped(false);
      setClozeInput('');
      setClozeFeedback(null);
    } finally {
      setBusy(false);
    }
  };

  const handleClozeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCard || clozeFeedback?.submitted) return;
    const correct = isAnswerCorrect(
      clozeInput,
      currentCard.item,
      accentSensitive,
    );
    setClozeFeedback({ submitted: true, correct, revealed: false });
  };

  // Keyboard shortcuts for flashcards on laptop
  useEffect(() => {
    if (!currentCard || currentCard.mode !== 'flashcard') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.code === 'Space' && !flipped) {
        e.preventDefault();
        setFlipped(true);
        return;
      }
      if (!flipped) return;
      if (e.key === '1') void handleRate('again');
      if (e.key === '2') void handleRate('hard');
      if (e.key === '3') void handleRate('good');
      if (e.key === '4') void handleRate('easy');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentCard, flipped, busy]);

  // 1. Active session finished -> Summary
  if (queue !== null && queue.length === 0) {
    const accuracy =
      stats.reviewed > 0 ? Math.round((stats.correct / stats.reviewed) * 100) : 0;
    return (
      <AppShell hideSessionBar>
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center space-y-4">
          <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
          <h1 className="text-xl font-bold">Session complete</h1>
          {stats.reviewed === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              No items were due in this scope.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--surface-subtle)] p-3 text-center">
              <div>
                <div className="text-lg font-bold">{stats.reviewed}</div>
                <div className="text-[11px] text-[var(--muted)]">Reviews</div>
              </div>
              <div>
                <div className="text-lg font-bold">{accuracy}%</div>
                <div className="text-[11px] text-[var(--muted)]">Correct</div>
              </div>
              <div>
                <div className="text-sm font-bold pt-1">
                  {stats.earliestNextDue
                    ? new Date(stats.earliestNextDue).toLocaleDateString()
                    : '—'}
                </div>
                <div className="text-[11px] text-[var(--muted)]">Next due</div>
              </div>
            </div>
          )}

          <div className="flex gap-2 justify-center pt-2">
            <button
              type="button"
              onClick={() => setQueue(null)}
              className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:border-[var(--accent)] cursor-pointer"
            >
              Change scope
            </button>
            <Link
              href="/"
              className="rounded-xl bg-[var(--accent)] text-white px-4 py-2 text-sm font-semibold hover:bg-[var(--accent-hover)]"
            >
              Back to Capture
            </Link>
          </div>
        </section>
      </AppShell>
    );
  }

  // 2. Active card view
  if (currentCard) {
    const item = currentCard.item;
    const state = reviewStateMap.get(item.id) ?? {
      item_id: item.id,
      user_id: item.user_id,
      ease: 2.5,
      interval_days: 0,
      repetitions: 0,
      lapses: 0,
      due_at: new Date().toISOString(),
      last_reviewed_at: null,
    };

    const previewInterval = (rating: ReviewRating) => {
      const next = applySm2(state, rating);
      return `${next.interval_days}d`;
    };

    return (
      <AppShell hideSessionBar>
        <div className="flex items-center justify-between text-xs text-[var(--muted)]">
          <span>
            {queue?.length} remaining · {stats.reviewed} done
          </span>
          <button
            type="button"
            onClick={() => setQueue(null)}
            className="hover:text-[var(--text)] underline cursor-pointer"
          >
            End session
          </button>
        </div>

        {currentCard.mode === 'flashcard' ? (
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium uppercase text-[var(--muted)]">
                {reverseDirection ? 'EN → ES' : 'ES → EN'} · {item.type}
              </span>
              {item.pos && (
                <span className="text-xs text-[var(--muted)]">{item.pos}</span>
              )}
            </div>

            <div className="py-6 text-center space-y-2">
              <div className="flex items-center justify-center gap-2">
                <div className="text-2xl font-bold tracking-tight">
                  {reverseDirection
                    ? item.translation || '(Untranslated)'
                    : item.text}
                </div>
                {!reverseDirection && <SpeakButton text={item.text} />}
              </div>
              {!reverseDirection &&
                item.lemma &&
                item.lemma.toLowerCase() !== item.text.toLowerCase() && (
                  <div className="text-xs text-[var(--muted)]">
                    lemma: {item.lemma}
                  </div>
                )}
            </div>

            {!flipped ? (
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="w-full rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold py-3 text-sm cursor-pointer"
              >
                Show answer
              </button>
            ) : (
              <div className="space-y-4 border-t border-[var(--border)] pt-4">
                <div className="text-center space-y-1.5">
                  <div className="flex items-center justify-center gap-2">
                    <div className="text-lg font-semibold text-[var(--accent)]">
                      {reverseDirection ? item.text : item.translation || '—'}
                    </div>
                    <SpeakButton text={item.text} />
                  </div>
                  {item.note && (
                    <p className="text-xs text-[var(--muted)]">{item.note}</p>
                  )}
                  {item.context_sentence && (
                    <p className="text-sm italic text-[var(--muted)] pt-1">
                      “{item.context_sentence}”
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      ['again', 'Again', 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25'],
                      ['hard', 'Hard', 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'],
                      ['good', 'Good', 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'],
                      ['easy', 'Easy', 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25'],
                    ] as const
                  ).map(([rating, label, tone]) => (
                    <button
                      key={rating}
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRate(rating)}
                      className={`rounded-xl border py-2.5 text-center transition-opacity hover:opacity-85 cursor-pointer ${tone}`}
                    >
                      <div className="text-xs font-bold">{label}</div>
                      <div className="text-[10px] opacity-80">
                        {previewInterval(rating)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        ) : (
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-[var(--accent-soft)] text-[var(--accent)] px-2 py-0.5 text-[11px] font-semibold uppercase">
                Fill in the blank
              </span>
              {item.pos && (
                <span className="text-xs text-[var(--muted)]">{item.pos}</span>
              )}
            </div>

            <div className="space-y-2 py-2">
              <p className="text-lg font-medium leading-relaxed">
                {currentCard.blankPrompt}
              </p>
              <p className="text-sm text-[var(--muted)]">
                Meaning: <strong className="text-[var(--text)]">{item.translation}</strong>
              </p>
            </div>

            {!clozeFeedback?.submitted ? (
              <form onSubmit={handleClozeSubmit} className="space-y-3">
                <input
                  type="text"
                  autoFocus
                  value={clozeInput}
                  onChange={(e) => setClozeInput(e.target.value)}
                  placeholder="Type the missing Spanish word…"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={!clozeInput.trim()}
                    className="flex-1 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white font-semibold py-2.5 text-sm cursor-pointer"
                  >
                    Check
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setClozeFeedback({
                        submitted: true,
                        correct: false,
                        revealed: true,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3.5 py-2.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" /> Show answer
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-3 border-t border-[var(--border)] pt-3">
                <div
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ${
                    clozeFeedback.correct
                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'bg-red-500/10 text-red-600 dark:text-red-400'
                  }`}
                >
                  {clozeFeedback.correct ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>
                    {clozeFeedback.correct
                      ? `Correct! "${item.text}"`
                      : `Answer: "${item.text}"${item.lemma && item.lemma !== item.text ? ` (lemma: ${item.lemma})` : ''}`}
                  </span>
                  <span className="ml-auto shrink-0">
                    <SpeakButton text={item.context_sentence || item.text} />
                  </span>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void handleRate(clozeFeedback.correct ? 'good' : 'again')
                  }
                  className="w-full rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold py-2.5 text-sm cursor-pointer"
                >
                  Continue ({clozeFeedback.correct ? 'Good' : 'Again'})
                </button>
              </div>
            )}
          </section>
        )}
      </AppShell>
    );
  }

  // 3. Setup / Scope picker
  return (
    <AppShell hideSessionBar>
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold">Review</h1>
          <button
            type="button"
            onClick={() =>
              void updateSettings({
                review_direction: reverseDirection ? 'es_en' : 'en_es',
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--accent)] cursor-pointer"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            {reverseDirection ? 'EN → ES' : 'ES → EN'}
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[var(--muted)]">
            Scope
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                ['due', 'All due'],
                ['episode', 'Episode due'],
                ['show', 'Show due'],
                ['quiz', 'Episode quiz'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setScope(value)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  scope === value
                    ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                    : 'bg-[var(--bg)] border-[var(--border)] hover:border-[var(--accent)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {scope === 'show' && (
          <div>
            <label className="block text-xs font-semibold text-[var(--muted)] mb-1">
              Show
            </label>
            <select
              value={effectiveShowId}
              onChange={(e) => setSelectedShowId(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
            >
              {shows.length === 0 && <option value="">No shows yet</option>}
              {shows.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {(scope === 'episode' || scope === 'quiz') && (
          <div>
            <label className="block text-xs font-semibold text-[var(--muted)] mb-1">
              Episode
            </label>
            <select
              value={effectiveEpisodeId}
              onChange={(e) => setSelectedEpisodeId(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
            >
              {episodes.length === 0 && (
                <option value="">No episodes yet</option>
              )}
              {episodes.map((ep) => {
                const show = shows.find((s) => s.id === ep.show_id);
                return (
                  <option key={ep.id} value={ep.id}>
                    {show ? `${show.name} · ${ep.label}` : ep.label}
                  </option>
                );
              })}
            </select>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[var(--muted)]">
            Mode
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['mixed', 'Mixed'],
                ['flashcard', 'Flashcards'],
                ['cloze', 'Fill-in-blank'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  mode === value
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]'
                    : 'bg-[var(--bg)] border-[var(--border)] hover:border-[var(--accent)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={buildSession}
          disabled={candidateItems.length === 0}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white font-semibold py-3 text-sm cursor-pointer"
        >
          {candidateItems.length > 0 ? (
            <>
              <Play className="h-4 w-4" />
              Start ({candidateItems.length}{' '}
              {candidateItems.length === 1 ? 'card' : 'cards'})
            </>
          ) : (
            <>
              <RotateCcw className="h-4 w-4" />
              No cards ready in this scope
            </>
          )}
        </button>
      </section>
    </AppShell>
  );
}
