'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CheckCircle2, XCircle } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { SpeakButton } from '@/components/SpeakButton';
import { useGrammarProgress } from '@/components/useGrammarProgress';
import { useVocab } from '@/components/VocabProvider';
import {
  buildGrammarSession,
  checkGrammarAnswer,
  findLibraryExamples,
  rateGrammarSession,
  type GrammarState,
} from '@/lib/grammar';
import {
  getLesson,
  type GrammarExercise,
  type GrammarLesson,
} from '@/lib/grammar-lessons';

/** Renders **marked** text as the highlighted part of an example. */
function Highlighted({ text }: { text: string }) {
  return (
    <>
      {text.split('**').map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="text-[var(--accent-text)]">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

function ExampleRow({ es, en }: { es: string; en: string }) {
  return (
    <li className="flex items-center gap-3 rounded-xl bg-[var(--surface-subtle)] px-3 py-2.5">
      <SpeakButton text={es.replaceAll('**', '').replaceAll(' / ', ', ')} />
      <div className="min-w-0">
        <div lang="es" className="text-lg font-black leading-snug">
          <Highlighted text={es} />
        </div>
        {en && <div className="text-sm text-[var(--muted)]">{en}</div>}
      </div>
    </li>
  );
}

export default function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const lesson = getLesson(lessonId);

  return (
    <AppShell hideSessionBar>
      {lesson ? (
        <Lesson key={lesson.id} lesson={lesson} />
      ) : (
        <section className="card-3d p-6 text-center space-y-4">
          <h1 className="text-lg font-black">Lesson not found</h1>
          <Link href="/grammar" className="btn-primary">
            Back to Grammar
          </Link>
        </section>
      )}
    </AppShell>
  );
}

function Lesson({ lesson }: { lesson: GrammarLesson }) {
  const { userId, items, settings } = useVocab();
  const { stateMap, ready, recordLesson } = useGrammarProgress(userId);
  const accentSensitive = settings?.accent_sensitive ?? false;
  const isReview = stateMap.has(lesson.id);

  const [cardIndex, setCardIndex] = useState(0);
  const [queue, setQueue] = useState<GrammarExercise[] | null>(null);
  const [answered, setAnswered] = useState<Record<string, boolean>>({});
  const [total, setTotal] = useState(0);
  const [typed, setTyped] = useState('');
  const [feedback, setFeedback] = useState<{
    answer: string;
    correct: boolean;
    accentMissed: boolean;
  } | null>(null);
  const [saved, setSaved] = useState<GrammarState | null>(null);

  const libraryExamples = useMemo(
    () => findLibraryExamples(lesson, items),
    [items, lesson],
  );

  const startExercises = () => {
    const session = buildGrammarSession(lesson, isReview);
    setQueue(session);
    setTotal(session.length);
    setAnswered({});
    setTyped('');
    setFeedback(null);
    setSaved(null);
  };

  const exercise = queue?.[0];
  const correctCount = Object.values(answered).filter(Boolean).length;

  const submit = (answer: string) => {
    if (!exercise || feedback) return;
    const result = checkGrammarAnswer(exercise, answer, accentSensitive);
    setFeedback({ answer, ...result });
    // Only the first try counts towards the score.
    setAnswered((prev) =>
      exercise.id in prev ? prev : { ...prev, [exercise.id]: result.correct },
    );
  };

  const next = () => {
    if (!queue || !exercise || !feedback) return;
    const rest = queue.slice(1);
    // Missed exercises come back at the end until they are right.
    const nextQueue = feedback.correct ? rest : [...rest, exercise];
    setQueue(nextQueue);
    setTyped('');
    setFeedback(null);
    if (nextQueue.length === 0) {
      void recordLesson(lesson.id, rateGrammarSession(correctCount, total)).then(setSaved);
    }
  };

  // 1. Explanation cards
  if (!queue) {
    const card = lesson.cards[cardIndex];
    const isLast = cardIndex === lesson.cards.length - 1;
    return (
      <>
        <TopBar label={lesson.title} value={cardIndex + 1} max={lesson.cards.length} />
        <section className="card-3d flashcard-face p-6 space-y-4">
          <h1 className="text-xl font-black">{card.title}</h1>
          <p className="text-[var(--text-secondary)]">{card.body}</p>
          <ul className="space-y-2">
            {card.examples.map((example) => (
              <ExampleRow key={example.es} {...example} />
            ))}
          </ul>
          {isLast && libraryExamples.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-extrabold text-[var(--muted)]">
                Spot it in your own library
              </h2>
              <ul className="space-y-2">
                {libraryExamples.map((example) => (
                  <ExampleRow key={example.es} {...example} />
                ))}
              </ul>
            </div>
          )}
          <div className="flex gap-2 pt-1">
            {cardIndex > 0 && (
              <button
                type="button"
                onClick={() => setCardIndex(cardIndex - 1)}
                className="btn-secondary"
              >
                Back
              </button>
            )}
            <button
              type="button"
              disabled={isLast && !ready}
              onClick={() => (isLast ? startExercises() : setCardIndex(cardIndex + 1))}
              className="btn-primary flex-1"
            >
              {isLast ? 'Practise' : 'Next'}
            </button>
          </div>
          {isReview && !isLast && (
            <button
              type="button"
              onClick={startExercises}
              className="w-full text-sm font-bold text-[var(--muted)] underline cursor-pointer"
            >
              Skip to practice
            </button>
          )}
        </section>
      </>
    );
  }

  // 2. Finished
  if (!exercise) {
    const passed = rateGrammarSession(correctCount, total) !== 'again';
    return (
      <section className="card-3d p-6 text-center space-y-4">
        <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" aria-hidden="true" />
        <h1 className="text-xl font-black">{passed ? 'Lesson complete' : 'Good practice'}</h1>
        <p>
          <strong>
            {correctCount} of {total}
          </strong>{' '}
          right first time.
          {!passed && ' Read the cards once more and try again.'}
        </p>
        {saved && (
          <p className="text-sm text-[var(--muted)]">
            Next review: {new Date(saved.due_at).toLocaleDateString()}
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              setQueue(null);
              setCardIndex(0);
            }}
            className="btn-secondary"
          >
            Go again
          </button>
          <Link href="/grammar" className="btn-primary">
            Continue
          </Link>
        </div>
      </section>
    );
  }

  // 3. Exercise
  const [before, after] = exercise.prompt.split('____');
  const fullSentence = `${before}${exercise.answer}${after}`;
  return (
    <>
      <TopBar label={lesson.title} value={total - queue.length} max={total} />
      <section className="card-3d flashcard-face p-6 space-y-5">
        <div className="space-y-1.5 py-2 text-center">
          <p className="text-sm text-[var(--muted)]">{exercise.en}</p>
          <p lang="es" className="text-2xl font-black leading-snug">
            {before}
            <span className={feedback ? 'text-[var(--accent-text)]' : 'text-[var(--muted)]'}>
              {feedback ? exercise.answer : '____'}
            </span>
            {after}
          </p>
        </div>

        {exercise.options ? (
          <div className="grid gap-2.5">
            {exercise.options.map((option) => {
              const tone = !feedback
                ? ''
                : option === exercise.answer
                  ? 'answer-right'
                  : option === feedback.answer
                    ? 'answer-wrong'
                    : '';
              return (
                <button
                  key={option}
                  type="button"
                  lang="es"
                  disabled={feedback !== null}
                  onClick={() => submit(option)}
                  className={`answer-key ${tone}`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        ) : (
          !feedback && (
            <form
              onSubmit={(e: React.FormEvent) => {
                e.preventDefault();
                if (typed.trim()) submit(typed);
              }}
              className="space-y-3"
            >
              <input
                key={exercise.id}
                type="text"
                lang="es"
                autoFocus
                autoCapitalize="none"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                aria-label="Missing Spanish word"
                placeholder="Type the missing word"
                className="input-3d w-full px-4 py-3 text-lg"
              />
              <button type="submit" disabled={!typed.trim()} className="btn-primary w-full">
                Check
              </button>
            </form>
          )
        )}

        {feedback && (
          <div className="space-y-4">
            <div
              role="status"
              className={`flex items-start gap-2.5 rounded-xl px-3 py-3 text-sm ${
                feedback.correct
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'bg-red-500/10 text-red-600 dark:text-red-400'
              }`}
            >
              {feedback.correct ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <strong className="block">
                  {feedback.correct ? 'Correct' : 'Not quite'}
                </strong>
                {!exercise.options && !feedback.correct && (
                  <span className="block">You wrote “{feedback.answer.trim()}”.</span>
                )}
                {exercise.why}
                {feedback.accentMissed && (
                  <span className="block">
                    Watch the accent: <strong>{exercise.answer}</strong>.
                  </span>
                )}
              </div>
              <SpeakButton text={fullSentence} />
            </div>
            <button type="button" autoFocus onClick={next} className="btn-primary w-full">
              Continue
            </button>
          </div>
        )}
      </section>
    </>
  );
}

function TopBar({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-[var(--muted)]">
        <span className="font-bold">{label}</span>
        <Link href="/grammar" className="underline hover:text-[var(--text)]">
          Exit
        </Link>
      </div>
      <div
        className="progress-3d"
        role="progressbar"
        aria-label="Lesson progress"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
      >
        <div className="progress-3d-fill" style={{ width: `${(value / max) * 100}%` }} />
      </div>
    </div>
  );
}
