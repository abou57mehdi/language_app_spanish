import test from 'node:test';
import assert from 'node:assert/strict';
import { applySm2, createInitialReviewState, sortReviewQueue } from '../sm2';
import {
  buildBlankPrompt,
  getLearnedStatus,
  isAnswerCorrect,
  normalizeText,
  stripAccents,
} from '../text';
import { buildAnkiCsv, buildExportPayload, mergeImportData } from '../export';

test('normalizeText trims, collapses whitespace, and lowercases', () => {
  assert.equal(normalizeText('  Tengo   QUE   irme  '), 'tengo que irme');
  assert.equal(stripAccents('canción ñandú'), 'cancion nandu');
});

test('buildBlankPrompt replaces word-boundary target accent-insensitively', () => {
  const res = buildBlankPrompt(
    'Estábamos hablando de la canción nueva.',
    'cancion',
  );
  assert.deepEqual(res, {
    masked: 'Estábamos hablando de la ____ nueva.',
    matched: true,
  });

  // Should not match substring inside another word
  const partial = buildBlankPrompt('¿Cómo estás hoy?', 'es');
  assert.equal(partial.matched, false);
});

test('isAnswerCorrect checks text and lemma with accent sensitivity setting', () => {
  const target = { text: 'canción', lemma: 'canción' };
  assert.equal(isAnswerCorrect('cancion', target, false), true);
  assert.equal(isAnswerCorrect('cancion', target, true), false);
  assert.equal(isAnswerCorrect('canción', target, true), true);

  const verbTarget = { text: 'fui', lemma: 'ir' };
  assert.equal(isAnswerCorrect('ir', verbTarget, false), true);
});

test('SM-2 transitions handle new cards and ease floor properly', () => {
  const t0 = new Date('2026-01-01T12:00:00Z');
  let state = createInitialReviewState('item-1', 'user-1', t0);
  assert.equal(getLearnedStatus(state), 'new');

  // Hard on new card gives 1 day (not 0)
  const hardFirst = applySm2(state, 'hard', t0);
  assert.equal(hardFirst.interval_days, 1);
  assert.equal(hardFirst.repetitions, 1);

  // Easy on new card gives 4 days
  const easyFirst = applySm2(state, 'easy', t0);
  assert.equal(easyFirst.interval_days, 4);
  assert.equal(easyFirst.ease, 2.65);

  // Good progression: 1d -> 3d -> round(3 * 2.5) = 8d
  state = applySm2(state, 'good', t0);
  assert.equal(state.interval_days, 1);
  assert.equal(getLearnedStatus(state), 'learning');

  state = applySm2(state, 'good', t0);
  assert.equal(state.interval_days, 3);

  state = applySm2(state, 'good', t0);
  assert.equal(state.interval_days, 8);
  assert.equal(getLearnedStatus(state), 'learned');

  // Repeated Again clamps ease at 1.3
  for (let i = 0; i < 10; i++) {
    state = applySm2(state, 'again', t0);
  }
  assert.equal(state.ease, 1.3);
  assert.equal(state.repetitions, 0);
});

test('sortReviewQueue puts overdue reviewed cards before new cards', () => {
  const now = new Date('2026-01-10T12:00:00Z');
  const items = [
    { id: 'new-1', created_at: '2026-01-01T00:00:00Z' },
    { id: 'due-1', created_at: '2026-01-05T00:00:00Z' },
  ];
  const states = new Map([
    [
      'new-1',
      createInitialReviewState('new-1', 'u1', new Date('2026-01-01T00:00:00Z')),
    ],
    [
      'due-1',
      {
        ...createInitialReviewState('due-1', 'u1', now),
        repetitions: 1,
        interval_days: 1,
        due_at: '2026-01-08T12:00:00Z',
      },
    ],
  ]);

  const ordered = sortReviewQueue(items, states, now);
  assert.deepEqual(
    ordered.map((i) => i.id),
    ['due-1', 'new-1'],
  );
});

test('export & mergeImportData dedupe by normalized_text and preserve latest review', () => {
  const payload = buildExportPayload({
    shows: [{ id: 's1', user_id: 'u-old', name: 'Elite', created_at: '2026-01-01T00:00:00Z' }],
    episodes: [
      { id: 'e1', user_id: 'u-old', show_id: 's1', label: 'S1E1', created_at: '2026-01-01T00:00:00Z' },
    ],
    items: [
      {
        id: 'i1',
        user_id: 'u-old',
        type: 'word',
        text: 'madrugar',
        normalized_text: 'madrugar',
        lemma: 'madrugar',
        translation: 'to wake up early',
        pos: 'verb',
        note: '',
        context_sentence: 'Tengo que madrugar mañana.',
        show_id: 's1',
        episode_id: 'e1',
        episodes_seen: ['e1'],
        seen_count: 3,
        tags: ['verb'],
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-02T00:00:00Z',
      },
    ],
    reviewStates: [
      {
        item_id: 'i1',
        user_id: 'u-old',
        ease: 2.65,
        interval_days: 4,
        repetitions: 1,
        lapses: 0,
        due_at: '2026-01-06T00:00:00Z',
        last_reviewed_at: '2026-01-02T00:00:00Z',
      },
    ],
    settings: null,
  });

  const merged = mergeImportData({
    userId: 'u-new',
    payload,
    existingShows: [{ id: 's-local', user_id: 'u-new', name: 'elite', created_at: '2026-01-01T00:00:00Z' }],
    existingEpisodes: [],
    existingItems: [
      {
        id: 'i-local',
        user_id: 'u-new',
        type: 'word',
        text: 'Madrugar',
        normalized_text: 'madrugar',
        lemma: 'madrugar',
        translation: 'to get up early',
        pos: 'verb',
        note: '',
        context_sentence: '',
        show_id: 's-local',
        episode_id: null,
        episodes_seen: [],
        seen_count: 1,
        tags: [],
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      },
    ],
    existingReviewStates: [],
  });

  assert.equal(merged.showsToUpsert.length, 0);
  assert.equal(merged.episodesToUpsert[0]?.show_id, 's-local');
  assert.equal(merged.itemsToUpsert[0]?.id, 'i-local');
  assert.equal(merged.itemsToUpsert[0]?.seen_count, 3);
  assert.deepEqual(merged.itemsToUpsert[0]?.episodes_seen, ['e1']);
  assert.equal(merged.reviewStatesToUpsert[0]?.item_id, 'i-local');

  const csv = buildAnkiCsv(
    merged.itemsToUpsert,
    [{ id: 's-local', user_id: 'u-new', name: 'Elite', created_at: '' }],
    merged.episodesToUpsert,
  );
  assert.match(csv, /"Front","Back","Tags"/);
  assert.match(csv, /Elite::S1E1/);
});
