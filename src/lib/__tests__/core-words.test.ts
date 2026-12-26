import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CORE_DAILY_GOAL,
  MAX_WAITING_REVIEWS,
  coreItemInput,
  getCoreProgress,
  isLooseCoreItem,
  parseCoreWords,
} from '../core';
import { CORE_TOPICS } from '../core-words';
import { applySm2, createKnownReviewState, isDue } from '../sm2';
import { buildBlankPrompt, getLearnedStatus } from '../text';
import type { ReviewState, VocabItem } from '../../types/vocab';

const NOW = new Date(2026, 0, 10, 12);
const WORDS = parseCoreWords(CORE_TOPICS);

function saved(index: number, known = false, created = NOW, show: string | null = null): VocabItem {
  const input = coreItemInput(WORDS[index], known);
  return {
    id: String(index), user_id: 'u1', type: input.type, text: input.text,
    normalized_text: WORDS[index].key, lemma: input.lemma, translation: input.translation,
    pos: input.pos, note: input.note,
    context_sentence: input.contextSentence, show_id: show, episode_id: null, episodes_seen: [],
    seen_count: 1, tags: input.tags, created_at: created.toISOString(), updated_at: '',
  };
}

test('the list has 500 different, complete words', () => {
  for (const topic of CORE_TOPICS) {
    const lines = topic.words.trim().split('\n');
    assert.equal(lines.length, 25, topic.title);
    for (const line of lines) {
      assert.equal(line.split('|').filter((part) => part && part === part.trim()).length, 4, line);
    }
  }
  assert.equal(WORDS.length, 500);
  const seen = new Set<string>();
  for (const { key } of WORDS) {
    assert.ok(!seen.has(key), `duplicate: ${key}`);
    seen.add(key);
  }
});

test('every example except for verbs can become a fill-in card', () => {
  const failing = WORDS.filter(
    (w) => w.pos !== 'verb' && !buildBlankPrompt(w.example, w.text).matched,
  ).map((w) => w.text);
  assert.deepEqual(failing, []);
});

test('nouns are stored without their article', () => {
  const house = WORDS.find((w) => w.text === 'casa')!;
  assert.deepEqual([house.article, house.pos], ['la', 'noun']);
  assert.match(coreItemInput(house, false).note, /^la casa · /);
  assert.equal(WORDS.filter((w) => /^(el|la|los|las) /.test(w.text)).length, 0);
});

test('saved words are skipped and only learned ones count towards the day', () => {
  const states = new Map<string, ReviewState>();
  assert.equal(getCoreProgress(WORDS, [], states, NOW).next, WORDS[0]);
  const items = [saved(0), saved(1, true), saved(3), saved(4, false, new Date(2026, 0, 9, 23, 59))];
  const progress = getCoreProgress(WORDS, items, states, NOW);
  assert.equal(progress.next, WORDS[2]);
  assert.equal(progress.today.length, 2);
  assert.equal(progress.covered, 4);
  assert.equal(progress.goalReached, false);
  const five = Array.from({ length: CORE_DAILY_GOAL }, (_, i) => saved(i));
  assert.equal(getCoreProgress(WORDS, five, states, NOW).goalReached, true);
  assert.equal(getCoreProgress(WORDS, five, states, new Date(2026, 0, 11, 1)).goalReached, false);
});

test('new words pause behind a pile of reviews, but not halfway through a day', () => {
  const old = Array.from({ length: MAX_WAITING_REVIEWS + 1 }, (_, i) => saved(i, false, new Date(2026, 0, 1)));
  assert.equal(getCoreProgress(WORDS, old, new Map(), NOW).paused, true);
  assert.equal(getCoreProgress(WORDS, old.slice(1), new Map(), NOW).paused, false);
  assert.equal(getCoreProgress(WORDS, [...old, saved(100)], new Map(), NOW).paused, false);
});

test('a known word counts as learned and comes back after a month', () => {
  const state = createKnownReviewState('i', 'u1', NOW);
  assert.equal(getLearnedStatus(state), 'learned');
  assert.equal(isDue(state, new Date(2026, 1, 8)), false);
  assert.equal(isDue(state, new Date(2026, 1, 10)), true);
  assert.ok(applySm2(state, 'good', NOW).interval_days > 30);
});

test('a core word moves to a show once it is seen in one', () => {
  assert.equal(isLooseCoreItem(saved(0)), true);
  assert.equal(isLooseCoreItem(saved(0, false, NOW, 'show')), false);
});
