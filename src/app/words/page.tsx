'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Layers } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { SpeakButton } from '@/components/SpeakButton';
import { ActionBar, TopBar } from '@/components/StepLayout';
import { useTopicWords } from '@/components/useTopicWords';
import { useVocab } from '@/components/VocabProvider';
import {
  CORE_DAILY_GOAL,
  coreItemInput,
  getCoreProgress,
  parseCoreWords,
  withArticle,
} from '@/lib/core';
import { CORE_TOPICS } from '@/lib/core-words';

const CORE_WORDS = parseCoreWords(CORE_TOPICS);

export default function CoreWordsPage() {
  return (
    <AppShell hideSessionBar focus>
      <CoreWords />
    </AppShell>
  );
}

function CoreWords() {
  const { userId, items, reviewStateMap, saveItem } = useVocab();
  const { words: topicWords, ready } = useTopicWords(userId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [skipPause, setSkipPause] = useState(false);

  // The learner's own topics come before the built-in list.
  const words = useMemo(
    () => [...topicWords.filter((word) => !word.refused), ...CORE_WORDS],
    [topicWords],
  );
  const progress = useMemo(
    () => getCoreProgress(words, items, reviewStateMap),
    [items, reviewStateMap, words],
  );
  const word = progress.next;

  const save = async (known: boolean) => {
    if (!word || busy) return;
    setBusy(true);
    setError(null);
    try {
      // The next word appears by itself once this one is in the library.
      await saveItem(coreItemInput(word, known));
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the word. Try again.');
    } finally {
      setBusy(false);
    }
  };

  // Otherwise a core word would flash up before the topic words arrive.
  if (!ready) return null;

  if (progress.goalReached || !word) {
    return (
      <section className="card-3d p-6 text-center space-y-4">
        <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" aria-hidden="true" />
        <h1 className="text-xl font-black">{word ? 'Done for today' : 'All words done'}</h1>
        {progress.today.length > 0 && (
          <ul className="space-y-1">
            {progress.today.map((item) => (
              <li key={item.id}>
                <strong><span lang="es">{item.text}</span></strong>{' '}
                <span className="text-[var(--muted)]">{item.translation}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-[var(--muted)]">
          {progress.covered} of {words.length} words so far
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          <Link href="/" className="btn-secondary">
            Home
          </Link>
          <Link href="/review" className="btn-primary">
            Practise now
          </Link>
        </div>
        {!word && (
          <Link href="/words/topic" className="block text-sm font-bold underline">
            Get words on a topic
          </Link>
        )}
      </section>
    );
  }

  if (progress.paused && !skipPause) {
    return (
      <section className="card-3d p-6 text-center space-y-4">
        <Layers className="h-10 w-10 text-[var(--accent-text)] mx-auto" aria-hidden="true" />
        <h1 className="text-xl font-black">Reviews first</h1>
        <p>
          {progress.waiting} cards are waiting. Clear some before you add new words.
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          <button type="button" onClick={() => setSkipPause(true)} className="btn-secondary">
            New words anyway
          </button>
          <Link href="/review" className="btn-primary">
            Review
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      <TopBar
        exitHref="/"
        label="Daily words"
        value={progress.today.length}
        max={CORE_DAILY_GOAL}
      />
      {error && (
        <p role="alert" className="bg-red-500/10 border border-red-500/20 px-3 py-2 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <section key={word.key} className="card-3d flashcard-face p-5 space-y-5">
        <p className="text-xs font-bold text-[var(--muted)]">{word.topic}</p>
        <div className="space-y-1 text-center">
          <div className="flex items-center justify-center gap-3">
            <h1 lang="es" className="text-[32px] leading-tight font-black">
              {withArticle(word)}
            </h1>
            <SpeakButton text={withArticle(word)} />
          </div>
          <p className="text-lg">{word.translation}</p>
        </div>
        <div className="flex items-center gap-3 bg-[var(--surface-subtle)] px-3 py-2">
          <SpeakButton text={word.example} />
          <div className="min-w-0">
            <p lang="es" className="font-black leading-snug">
              {word.example}
            </p>
            <p className="text-sm text-[var(--muted)]">{word.exampleMeaning}</p>
          </div>
        </div>
      </section>
      <ActionBar>
        <button type="button" disabled={busy} onClick={() => void save(true)} className="btn-secondary">
          I know this
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void save(false)}
          className="btn-primary flex-1"
        >
          Learn it
        </button>
      </ActionBar>
    </>
  );
}
