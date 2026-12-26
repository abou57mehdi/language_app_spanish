import test from 'node:test';
import assert from 'node:assert/strict';
import { GRAMMAR_LESSONS } from '../grammar-lessons';
import {
  SESSION_SIZE,
  buildGrammarSession,
  buildLessonPages,
  checkGrammarAnswer,
  findLibraryExamples,
  getLessonStatus,
  mergeGrammarStates,
  rateGrammarSession,
  scheduleLesson,
  type GrammarState,
} from '../grammar';

const NOW = new Date('2026-01-10T12:00:00Z');

function makeState(lesson_id: string, last: string, interval_days = 1): GrammarState {
  return {
    lesson_id, user_id: 'u1', ease: 2.5, interval_days, repetitions: 1, lapses: 0,
    due_at: new Date(new Date(last).getTime() + interval_days * 86_400_000).toISOString(),
    last_reviewed_at: last,
  };
}

test('lesson content is well formed', () => {
  assert.equal(new Set(GRAMMAR_LESSONS.map((l) => l.id)).size, GRAMMAR_LESSONS.length);
  for (const lesson of GRAMMAR_LESSONS) {
    assert.equal(new Set(lesson.exercises.map((e) => e.id)).size, lesson.exercises.length);
    for (const card of lesson.cards) {
      for (const ex of card.examples) {
        assert.equal(ex.es.split('**').length % 2, 1, `unbalanced ** in ${ex.es}`);
      }
    }
    for (const e of lesson.exercises) {
      assert.equal(e.prompt.split('____').length, 2, `${lesson.id}/${e.id} blank`);
      assert.ok(e.why && e.en && e.answer);
      if (e.options) {
        assert.equal(e.options.filter((o) => o === e.answer).length, 1, `${lesson.id}/${e.id}`);
        assert.equal(new Set(e.options).size, e.options.length);
      }
    }
  }
});

test('every lesson fills a first session and a review session', () => {
  for (const lesson of GRAMMAR_LESSONS) {
    for (const isReview of [false, true]) {
      const session = buildGrammarSession(lesson, isReview);
      assert.equal(session.length, SESSION_SIZE);
      assert.equal(new Set(session.map((e) => e.id)).size, SESSION_SIZE);
      assert.equal(session.filter((e) => !e.options).length, isReview ? 4 : 2);
    }
  }
});

test('long cards are split into pages without losing content', () => {
  for (const lesson of GRAMMAR_LESSONS) {
    const pages = buildLessonPages(lesson);
    for (const card of lesson.cards) {
      const own = pages.filter((p) => p.title === card.title);
      assert.equal(own.flatMap((p) => p.paragraphs).join(' '), card.body);
      assert.deepEqual(own.at(-1)!.examples, card.examples);
    }
    for (const p of pages) {
      assert.ok(p.examples.length <= (p.paragraphs.length ? 3 : 5), `${lesson.id}: ${p.title}`);
    }
    assert.equal(buildLessonPages(lesson, [{ es: 'x', en: '' }]).length, pages.length + 1);
  }
});

test('typed answers follow the accent setting and flag a missed accent', () => {
  const tu = GRAMMAR_LESSONS[2].exercises.find((e) => e.id === 'type-tu')!;
  assert.deepEqual(checkGrammarAnswer(tu, ' Tú ', false), { correct: true, accentMissed: false });
  assert.deepEqual(checkGrammarAnswer(tu, 'tu', false), { correct: true, accentMissed: true });
  assert.equal(checkGrammarAnswer(tu, 'tu', true).correct, false);
  assert.equal(checkGrammarAnswer(tu, 'yo', false).correct, false);
});

test('session score maps to a rating', () => {
  assert.equal(rateGrammarSession(8, 8), 'good');
  assert.equal(rateGrammarSession(7, 8), 'good');
  assert.equal(rateGrammarSession(5, 8), 'hard');
  assert.equal(rateGrammarSession(4, 8), 'again');
});

test('early practice does not stretch the schedule, but a bad result resets it', () => {
  const first = scheduleLesson(undefined, 'ser', 'u1', 'good', NOW);
  assert.equal(first.interval_days, 1);
  assert.equal('item_id' in first, false);
  assert.equal(getLessonStatus(first, NOW), 'done');
  assert.equal(scheduleLesson(first, 'ser', 'u1', 'good', NOW), first);
  assert.equal(scheduleLesson(first, 'ser', 'u1', 'again', NOW).repetitions, 0);
  const later = new Date(NOW.getTime() + 2 * 86_400_000);
  assert.equal(getLessonStatus(first, later), 'due');
  assert.equal(scheduleLesson(first, 'ser', 'u1', 'good', later).interval_days, 3);
});

test('merge pushes only newer pending results and does not revive deleted ones', () => {
  const remote = [makeState('a', '2026-01-05T00:00:00Z'), makeState('b', '2026-01-09T00:00:00Z')];
  const local = [
    makeState('a', '2026-01-08T00:00:00Z'),
    makeState('b', '2026-01-02T00:00:00Z'),
    makeState('c', '2026-01-02T00:00:00Z'),
  ];
  const { states, toPush } = mergeGrammarStates(remote, local, ['a', 'b']);
  assert.deepEqual(toPush.map((s) => s.lesson_id), ['a']);
  assert.deepEqual(states.map((s) => s.lesson_id).sort(), ['a', 'b']);
  assert.equal(states.find((s) => s.lesson_id === 'b')!.last_reviewed_at, '2026-01-09T00:00:00Z');
});

test('library examples match whole words and respect accents', () => {
  const pronouns = GRAMMAR_LESSONS[2];
  const item = (text: string, context_sentence = '') =>
    ({ text, context_sentence, type: 'word' as const, translation: 'x' });
  const found = findLibraryExamples(pronouns, [
    item('casa', 'Tu casa es bonita.'),
    item('hola', '¿Y tú?'),
    item('mayo', 'En mayo.'),
    { ...item('Él no viene'), type: 'sentence', translation: 'He is not coming' },
  ]);
  assert.deepEqual(found, [
    { es: '¿Y tú?', en: '' },
    { es: 'Él no viene', en: 'He is not coming' },
  ]);
});
