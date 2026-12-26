import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { coreItemInput, coreItemsToday, getWordGroup } from '../core';
import { SUGGESTION_COUNT, freshSuggestions, parseSuggestions, suggestTopicWords } from '../topic-words';

const entry = (word: string, extra: object = {}) => ({
  word, article: 'el', pos: 'noun', english: 'x', example: 'Aquí está.', exampleEnglish: 'Here it is.', ...extra,
});
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.GEMINI_API_KEY;
});

test('suggestions are cleaned, and broken or repeated ones dropped', () => {
  const words = parseSuggestions(
    {
      words: [
        entry('la portería', { article: '' }),
        entry('Portería', { article: 'la' }),
        entry('jugar', { article: 'none', pos: 'verb' }),
        entry('balón', { example: '' }),
        entry('fan', { english: 'y'.repeat(200) }),
        null,
        'text',
      ],
    },
    'football',
  );
  assert.deepEqual(words.map((w) => [w.text, w.article]), [['portería', 'la'], ['jugar', '']]);
  assert.throws(() => parseSuggestions({ words: [] }, 'x'), /No usable words/);
  assert.throws(() => parseSuggestions(null, 'x'), /No usable words/);
});

test('words the learner already has are left out, up to the page limit', () => {
  const words = parseSuggestions({ words: Array.from({ length: 30 }, (_, i) => entry('palabra' + i)) }, 'x');
  const fresh = freshSuggestions(words, new Set([words[0].key, words[2].key]));
  assert.equal(fresh.length, SUGGESTION_COUNT);
  assert.deepEqual(fresh.slice(0, 2).map((w) => w.text), ['palabra1', 'palabra3']);
});

test('the request names the topic and the words to avoid', async () => {
  let prompt = '';
  process.env.GEMINI_API_KEY = 'g';
  globalThis.fetch = (async (_url: unknown, init: { body: string }) => {
    prompt = JSON.parse(init.body).contents[0].parts[0].text;
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ words: [entry('gol')] }) }] } }] });
  }) as unknown as typeof fetch;
  assert.equal((await suggestTopicWords('football', ['balón', 'partido']))[0].text, 'gol');
  assert.match(prompt, /Topic: "football"/);
  assert.match(prompt, /\["balón","partido"\]/);
});

test('category words are separate from the daily words, older ones too', () => {
  const [word] = parseSuggestions({ words: [entry('gol')] }, 'known');
  const { tags } = coreItemInput(word, false);
  assert.deepEqual(tags, ['topic:known']);
  for (const itemTags of [tags, ['core', 'topic:football']]) {
    const item = { tags: itemTags, show_id: null, episode_id: null, episodes_seen: [], created_at: new Date().toISOString() };
    assert.equal(coreItemsToday([item]).length, 0);
    assert.equal(getWordGroup(item), 'topic');
  }
});
