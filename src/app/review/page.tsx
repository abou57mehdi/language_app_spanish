'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Eye,
  Play,
  RotateCcw,
  Star,
  Waves,
  X,
  XCircle,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { SpeakButton } from '@/components/SpeakButton';
import { useVocab } from '@/components/VocabProvider';
import { applySm2, isDue, sortReviewQueue } from '@/lib/sm2';
import { buildBlankPrompt, isAnswerCorrect } from '@/lib/text';
import type { ReviewRating, VocabItem } from '@/types/vocab';

type ReviewScope = 'due' | 'episode' | 'show' | 'quiz';
type ReviewMode = 'mixed' | 'flashcard' | 'cloze';

interface SessionCard {
  item: VocabItem;
  mode: 'flashcard' | 'cloze';
  blankPrompt?: string;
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
  const [saveError, setSaveError] = useState<string | null>(null);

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
    setSaveError(null);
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
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save your answer. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const toggleDirection = async () => {
    setSaveError(null);
    try {
      await updateSettings({
        review_direction: reverseDirection ? 'es_en' : 'en_es',
      });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save the setting. Try again.');
    }
  };

  const errorNote = saveError && (
    <p role="alert" className="bg-red-500/10 border border-red-500/20 px-3 py-2 text-xs text-red-600 dark:text-red-400">{saveError}</p>
  );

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
        <section className="card-3d p-6 text-center space-y-4">
          <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
          <h1 className="text-xl font-bold">Session complete</h1>
          {stats.reviewed === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              No items were due in this scope.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2 bg-[var(--surface-subtle)] p-3 text-center">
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
              className="btn-secondary"
            >
              Change scope
            </button>
            <Link
              href="/"
              className="btn-primary"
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
    const sessionTotal = stats.reviewed + (queue?.length ?? 0);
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
            onClick={() => {
              setQueue(null);
              setSaveError(null);
            }}
            className="hover:text-[var(--text)] underline cursor-pointer"
          >
            End session
          </button>
        </div>

        <div
          className="progress-3d"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={sessionTotal}
          aria-valuenow={stats.reviewed}
        >
          <div
            className="progress-3d-fill"
            style={{
              width: `${sessionTotal > 0 ? Math.min(100, Math.round((stats.reviewed / sessionTotal) * 100)) : 0}%`,
            }}
          />
        </div>

        {errorNote}

        {currentCard.mode === 'flashcard' ? (
          <div className="perspective-[1200px]">
            <div
              className={`grid transform-3d transition-transform duration-500 motion-reduce:transition-none ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front face */}
              <section
                aria-hidden={flipped}
                inert={flipped}
                className="card-3d flashcard-face col-start-1 row-start-1 flex flex-col p-6 space-y-5 backface-hidden"
              >
                <div className="flex items-center justify-between">
                  <span className="bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-extrabold uppercase text-[var(--muted)]">
                    {reverseDirection ? 'EN → ES' : 'ES → EN'} · {item.type}
                  </span>
                  {item.pos && (
                    <span className="text-xs text-[var(--muted)]">{item.pos}</span>
                  )}
                </div>

                <div className="flex-1 flex flex-col justify-center py-6 text-center space-y-2">
                  <div className="flex items-center justify-center gap-2">
                    <div
                      className="text-[32px] leading-tight font-black tracking-tight"
                      lang={reverseDirection ? 'en' : 'es'}
                    >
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

                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className="btn-primary w-full"
                >
                  Show answer
                </button>
              </section>

              {/* Back face */}
              <section
                aria-hidden={!flipped}
                inert={!flipped}
                className="card-3d flashcard-face col-start-1 row-start-1 flex flex-col p-6 space-y-4 backface-hidden rotate-y-180"
              >
                <div className="flex items-center justify-between">
                  <span className="bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-extrabold uppercase text-[var(--muted)]">
                    {reverseDirection ? 'EN → ES' : 'ES → EN'} · {item.type}
                  </span>
                  {item.pos && (
                    <span className="text-xs text-[var(--muted)]">{item.pos}</span>
                  )}
                </div>

                <div className="flex-1 flex flex-col justify-center text-center space-y-1.5">
                  <div className="flex items-center justify-center gap-2">
                    <div
                      className="text-xl font-black text-[var(--accent-text)]"
                      lang={reverseDirection ? 'es' : 'en'}
                    >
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
                      ['again', 'Again', X, 'rate-again'],
                      ['hard', 'Hard', Waves, 'rate-hard'],
                      ['good', 'Good', Check, 'rate-good'],
                      ['easy', 'Easy', Star, 'rate-easy'],
                    ] as const
                  ).map(([rating, label, Icon, tone]) => (
                    <button
                      key={rating}
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRate(rating)}
                      className={`rate-key ${tone}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{label}</span>
                      <span className="rate-interval">
                        {previewInterval(rating)}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </div>
        ) : (
          <section className="card-3d p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="bg-[var(--accent-soft)] text-[var(--accent-text)] px-2 py-0.5 text-[11px] font-extrabold uppercase">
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
                  className="w-full border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={!clozeInput.trim()}
                    className="btn-primary flex-1"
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
                    className="btn-secondary !px-3.5 !text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" /> Show answer
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-3 border-t border-[var(--border)] pt-3">
                <div
                  className={`flex items-center gap-2 px-3 py-2.5 text-sm font-medium ${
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
                  className="btn-primary w-full"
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
      {errorNote}
      <section className="card-3d p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-black">Review</h1>
          <button
            type="button"
            onClick={() => void toggleDirection()}
            className="inline-flex items-center gap-1.5 border-2 border-[var(--border)] px-3 py-1.5 text-xs font-extrabold hover:border-[var(--border-strong)] cursor-pointer"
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
                className={`border-2 px-3 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                  scope === value
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--accent)]'
                    : 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--border-strong)]'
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
              className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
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
              className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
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
                className={`border-2 px-3 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                  mode === value
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--accent)]'
                    : 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--border-strong)]'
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
          className="btn-primary w-full"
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
