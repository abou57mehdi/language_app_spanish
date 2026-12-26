'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  CheckCircle2,
  Clapperboard,
  CookingPot,
  Dumbbell,
  GraduationCap,
  HeartPulse,
  Loader2,
  Music,
  PawPrint,
  Plane,
  ShoppingCart,
  Smile,
  TreePine,
  Trophy,
  Utensils,
  Wifi,
  type LucideIcon,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ActionBar, TopBar } from '@/components/StepLayout';
import { useTopicWords } from '@/components/useTopicWords';
import { useVocab } from '@/components/VocabProvider';
import { WordCard } from '@/components/WordCard';
import { coreItemInput, parseCoreWords, withArticle, type CoreWord } from '@/lib/core';
import { CORE_TOPICS } from '@/lib/core-words';
import { freshSuggestions, MAX_EXCLUDED, TOPICS, type Topic } from '@/lib/topic-words';

const CORE_KEYS = parseCoreWords(CORE_TOPICS).map((word) => word.key);
const PAGE_SIZE = 5;
const ICONS: Record<Topic, LucideIcon> = {
  football: Trophy,
  cooking: CookingPot,
  restaurant: Utensils,
  shopping: ShoppingCart,
  travel: Plane,
  health: HeartPulse,
  fitness: Dumbbell,
  work: Briefcase,
  school: GraduationCap,
  music: Music,
  'films & TV': Clapperboard,
  internet: Wifi,
  animals: PawPrint,
  nature: TreePine,
  feelings: Smile,
};

export default function TopicWordsPage() {
  return (
    <AppShell hideSessionBar focus>
      <TopicWords />
    </AppShell>
  );
}

function TopicWords() {
  const { userId, items, saveItem } = useVocab();
  const { words: earlier, ready, problem, add } = useTopicWords(userId);

  const [topic, setTopic] = useState<Topic | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<CoreWord[] | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [learning, setLearning] = useState(false);

  const savedKeys = useMemo(() => new Set(items.map((item) => item.normalized_text)), [items]);
  const wordsIn = (name: Topic) => earlier.filter((word) => word.topic === name && !word.refused);
  const leftIn = (name: Topic) => wordsIn(name).filter((word) => !savedKeys.has(word.key));

  /** Words already added come first; new ones are only fetched when none are left. */
  const open = (name: Topic) => {
    if (leftIn(name).length === 0) return void ask(name);
    setTopic(name);
    setError(null);
    setLearning(true);
    window.scrollTo(0, 0);
  };

  const ask = async (wanted: Topic) => {
    if (busy) return;
    setTopic(wanted);
    setBusy(true);
    setError(null);
    try {
      const exclude = earlier
        .filter((word) => word.topic === wanted)
        .map((word) => word.text)
        .slice(-MAX_EXCLUDED);
      const res = await fetch('/api/topic-words', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: wanted, exclude }),
      });
      const data = (await res.json().catch(() => ({}))) as { words?: CoreWord[]; error?: string };
      if (!res.ok || !data.words) throw new Error(data.error ?? 'Could not get words. Try again.');
      const taken = new Set([
        ...CORE_KEYS,
        ...savedKeys,
        ...earlier.map((word) => word.key),
      ]);
      const fresh = freshSuggestions(data.words, taken);
      if (fresh.length === 0) {
        setError(`You already have the useful words for ${wanted}. Try another category.`);
        return;
      }
      setSuggestions(fresh);
      setPageIndex(0);
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not get words. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!suggestions || busy) return;
    setBusy(true);
    setError(null);
    try {
      await add(suggestions.map((word) => ({ ...word, refused: false })));
      setSuggestions(null);
      setLearning(true);
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the words. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const learn = async (word: CoreWord, known: boolean) => {
    if (busy) return;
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

  const errorNote = error && (
    <p role="alert" className="bg-red-500/10 border border-red-500/20 px-3 py-2 text-xs text-red-600 dark:text-red-400">
      {error}
    </p>
  );

  // 1. What is in it
  if (suggestions && topic) {
    const pageCount = Math.ceil(suggestions.length / PAGE_SIZE);
    const visible = suggestions.slice(pageIndex * PAGE_SIZE, (pageIndex + 1) * PAGE_SIZE);
    return (
      <>
        <TopBar exitHref="/" label={topic} value={pageIndex + 1} max={pageCount} />
        {errorNote}
        <section className="card-3d p-4">
          <ul className="space-y-2">
            {visible.map((word) => (
              <li key={word.key} className="bg-[var(--surface-subtle)] px-3 py-2">
                <strong lang="es" className="block">
                  {withArticle(word)}
                </strong>
                <span lang="en" className="block">
                  {word.translation}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <ActionBar>
          {pageCount > 1 && (
            <button
              type="button"
              onClick={() => setPageIndex((pageIndex + 1) % pageCount)}
              className="btn-secondary"
            >
              See more
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => void save()}
            className="btn-primary flex-1"
          >
            Add {suggestions.length === 1 ? 'this word' : `all ${suggestions.length}`}
          </button>
        </ActionBar>
      </>
    );
  }

  // 2. Learn them, at the learner's own pace
  if (learning && topic) {
    const total = wordsIn(topic).length;
    const left = leftIn(topic);
    if (left.length > 0) {
      return (
        <>
          <TopBar exitHref="/" label={topic} value={total - left.length} max={total} />
          {errorNote}
          <WordCard word={left[0]} busy={busy} onSave={(known) => void learn(left[0], known)} />
        </>
      );
    }
    return (
      <section className="card-3d p-6 text-center space-y-4">
        <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" aria-hidden="true" />
        <h1 className="text-xl font-black first-letter:uppercase">{topic} done</h1>
        <p>You went through all {total} words. They will come back in your reviews.</p>
        {errorNote}
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setError(null);
              setLearning(false);
            }}
            className="btn-secondary"
          >
            Categories
          </button>
          <button type="button" disabled={busy} onClick={() => void ask(topic)} className="btn-primary">
            {busy ? 'Loading…' : 'More words'}
          </button>
        </div>
      </section>
    );
  }

  // 3. Categories
  return (
    <section className="space-y-3 pb-4">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-lg font-black">Pick a category</h1>
        <Link href="/" className="text-xs text-[var(--muted)] underline">
          Exit
        </Link>
      </div>
      {problem ? (
        <p role="alert" className="text-sm">
          {problem === 'missing-table'
            ? 'One setup step is left: run the topic words script in the Supabase SQL Editor.'
            : 'Could not load your words. Check your connection and open this page again.'}
        </p>
      ) : (
        <>
          {errorNote}
          <div className="grid grid-cols-3 gap-2.5">
            {TOPICS.map((name) => {
              const loading = busy && topic === name;
              const left = leftIn(name).length;
              const Icon = loading ? Loader2 : ICONS[name];
              return (
                <button
                  key={name}
                  type="button"
                  disabled={busy || !ready}
                  aria-busy={loading}
                  onClick={() => open(name)}
                  className={`card-3d flex cursor-pointer flex-col items-center gap-2 px-1 py-4 text-xs font-extrabold hover:border-[var(--border-strong)] ${
                    busy && !loading ? 'opacity-40' : ''
                  }`}
                >
                  <Icon
                    className={`h-6 w-6 text-[var(--muted)] ${loading ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="first-letter:uppercase">{loading ? 'Loading…' : name}</span>
                  {left > 0 && (
                    <span className="font-normal text-[var(--muted)]">{left} to learn</span>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
