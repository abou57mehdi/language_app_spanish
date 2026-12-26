import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { translateText } from '../translate';

const RESULT = { kind: 'word', translation: 'I have', lemma: 'tener', pos: 'verb', note: '' };
const realFetch = globalThis.fetch;
const realError = console.error;
let calls: string[] = [];

const gemini = (text: string) =>
  Response.json({ candidates: [{ content: { parts: [{ text }] } }] });
const openRouter = () =>
  Response.json({ choices: [{ message: { content: JSON.stringify({ ...RESULT, note: 'backup' }) } }] });

function mockGemini(reply: () => Response | Promise<Response>) {
  globalThis.fetch = (async (input: unknown) => {
    const host = new URL(String(input)).host;
    calls.push(host);
    return host === 'openrouter.ai' ? openRouter() : reply();
  }) as typeof fetch;
}

beforeEach(() => {
  calls = [];
  console.error = () => {};
  process.env.GEMINI_API_KEY = 'g';
  process.env.OPENROUTER_API_KEY = 'o';
});
afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
  delete process.env.GEMINI_API_KEY;
  delete process.env.OPENROUTER_API_KEY;
});

test('Gemini answers without touching the backup', async () => {
  mockGemini(() => gemini(JSON.stringify(RESULT)));
  assert.deepEqual(await translateText('tengo'), RESULT);
  assert.deepEqual(calls, ['generativelanguage.googleapis.com']);
});

test('the backup covers a limit, an outage, a timeout and unreadable output', async () => {
  const failures: Array<() => Response | Promise<Response>> = [
    () => new Response('', { status: 429 }),
    () => new Response('down', { status: 503 }),
    () => Promise.reject(new DOMException('timed out', 'TimeoutError')),
    () => gemini('not json'),
    () => gemini(JSON.stringify({ ...RESULT, translation: '' })),
  ];
  for (const failure of failures) {
    mockGemini(failure);
    assert.equal((await translateText('tengo')).note, 'backup');
  }
});

test('either key works alone, and errors keep their status', async () => {
  mockGemini(() => new Response('', { status: 429 }));
  delete process.env.OPENROUTER_API_KEY;
  await assert.rejects(translateText('tengo'), { status: 429 });
  delete process.env.GEMINI_API_KEY;
  await assert.rejects(translateText('tengo'), { status: 500 });
  calls = [];
  process.env.OPENROUTER_API_KEY = 'o';
  assert.equal((await translateText('tengo')).note, 'backup');
  assert.deepEqual(calls, ['openrouter.ai']);
});
