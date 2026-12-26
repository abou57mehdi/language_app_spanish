import { applySm2, createInitialReviewState, isDue } from './sm2';
import { isAnswerCorrect } from './text';
import type { GrammarExample, GrammarExercise, GrammarLesson } from './grammar-lessons';
import type { ReviewRating, ReviewState, VocabItem } from '@/types/vocab';

export const SESSION_SIZE = 8;

/** One spaced-repetition schedule per lesson (the rule), not per exercise. */
export type GrammarState = Omit<ReviewState, 'item_id'> & { lesson_id: string };

export type LessonStatus = 'new' | 'done' | 'due';

export function getLessonStatus(
  state: GrammarState | undefined,
  now: Date = new Date(),
): LessonStatus {
  if (!state) return 'new';
  return new Date(state.due_at).getTime() <= now.getTime() ? 'due' : 'done';
}

function shuffle<T>(list: T[], random: () => number): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** A fresh random set each time: mostly tapping at first, more typing in reviews. */
export function buildGrammarSession(
  lesson: GrammarLesson,
  isReview: boolean,
  random: () => number = Math.random,
): GrammarExercise[] {
  const typedCount = isReview ? 4 : 2;
  const tap = lesson.exercises.filter((e) => e.options);
  const typed = lesson.exercises.filter((e) => !e.options);
  return [
    ...shuffle(tap, random)
      .slice(0, SESSION_SIZE - typedCount)
      .map((e) => ({ ...e, options: shuffle(e.options ?? [], random) })),
    ...shuffle(typed, random).slice(0, typedCount),
  ];
}

export function checkGrammarAnswer(
  exercise: GrammarExercise,
  answer: string,
  accentSensitive: boolean,
): { correct: boolean; accentMissed: boolean } {
  if (exercise.options) {
    return { correct: answer === exercise.answer, accentMissed: false };
  }
  const target = { text: exercise.answer };
  const correct = isAnswerCorrect(answer, target, accentSensitive);
  return {
    correct,
    accentMissed: correct && !isAnswerCorrect(answer, target, true),
  };
}

export function rateGrammarSession(correct: number, total: number): ReviewRating {
  const ratio = total > 0 ? correct / total : 0;
  if (ratio >= 0.85) return 'good';
  if (ratio >= 0.6) return 'hard';
  return 'again';
}

/**
 * Extra practice before a lesson is due only counts when it goes badly;
 * otherwise repeating a lesson twice in a day would push it weeks away.
 */
export function scheduleLesson(
  state: GrammarState | undefined,
  lessonId: string,
  userId: string,
  rating: ReviewRating,
  now: Date = new Date(),
): GrammarState {
  const current: ReviewState = state
    ? { ...state, item_id: lessonId }
    : createInitialReviewState(lessonId, userId, now);
  if (state && !isDue(current, now) && rating !== 'again') return state;
  const next = applySm2(current, rating, now);
  return {
    lesson_id: lessonId,
    user_id: userId,
    ease: next.ease,
    interval_days: next.interval_days,
    repetitions: next.repetitions,
    lapses: next.lapses,
    due_at: next.due_at,
    last_reviewed_at: next.last_reviewed_at,
  };
}

/** Synced progress wins, except for local results that are pending and newer. */
export function mergeGrammarStates(
  remote: GrammarState[],
  local: GrammarState[],
  pendingIds: string[],
): { states: GrammarState[]; toPush: GrammarState[] } {
  const time = (s: GrammarState) => new Date(s.last_reviewed_at ?? 0).getTime();
  const byId = new Map(remote.map((s) => [s.lesson_id, s]));
  const toPush = local.filter((s) => {
    if (!pendingIds.includes(s.lesson_id)) return false;
    const synced = byId.get(s.lesson_id);
    return !synced || time(s) > time(synced);
  });
  for (const s of toPush) byId.set(s.lesson_id, s);
  return { states: [...byId.values()], toPush };
}

/** Above either limit a card is split, so a page never outgrows a phone screen. */
const MAX_BODY_CHARS = 130;
const MAX_EXAMPLES_WITH_BODY = 3;
/** Longer saved sentences are skipped as examples. */
const MAX_LIBRARY_CHARS = 80;

export interface LessonPage {
  title: string;
  /** One short paragraph per sentence. */
  paragraphs: string[];
  examples: GrammarExample[];
}

/** Turns lesson cards into screen-sized pages: explanation first, then examples. */
export function buildLessonPages(
  lesson: GrammarLesson,
  libraryExamples: GrammarExample[] = [],
): LessonPage[] {
  const pages = lesson.cards.flatMap(({ title, body, examples }): LessonPage[] => {
    const paragraphs = body.replace(/([.?!]) +(?=[A-Z])/g, '$1\n').split('\n');
    if (body.length <= MAX_BODY_CHARS && examples.length <= MAX_EXAMPLES_WITH_BODY) {
      return [{ title, paragraphs, examples }];
    }
    return [
      { title, paragraphs, examples: examples.slice(0, 1) },
      { title, paragraphs: [], examples },
    ];
  });
  if (libraryExamples.length > 0) {
    pages.push({
      title: 'Spot it in your own library',
      paragraphs: ['You saved these yourself.'],
      examples: libraryExamples,
    });
  }
  return pages;
}

/** The learner's own saved text containing one of the lesson's forms. */
export function findLibraryExamples(
  lesson: GrammarLesson,
  items: Pick<VocabItem, 'text' | 'type' | 'translation' | 'context_sentence'>[],
  limit = 3,
): { es: string; en: string }[] {
  const words = new Set(lesson.libraryWords);
  const found = new Map<string, { es: string; en: string }>();
  for (const item of items) {
    if (found.size >= limit) break;
    const context = item.context_sentence.trim();
    const candidates = [
      ...(item.type === 'word' ? [] : [{ es: item.text.trim(), en: item.translation }]),
      // The translation belongs to the saved word, not to its whole sentence.
      ...(context ? [{ es: context, en: '' }] : []),
    ];
    const match = candidates.find(({ es }) =>
      es.length <= MAX_LIBRARY_CHARS &&
      (es.toLowerCase().normalize('NFC').match(/\p{L}+/gu) ?? []).some((w) => words.has(w)),
    );
    if (match) found.set(match.es.toLowerCase(), match);
  }
  return [...found.values()];
}
