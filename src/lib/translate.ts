import { AiError, askAi } from './ai';
import type { ItemKind, TranslationResult } from '@/types/vocab';

/** Gemini normally answers in about a second; past this the backup takes over. */
const GEMINI_TIMEOUT_MS = 8_000;

function buildPrompt(text: string): string {
  return [
    'You are a Spanish-to-English translator helping a learner watching Spanish TV series.',
    'Translate the Spanish input into natural English (handling informal dialogue, slang, and regional Spanish).',
    'Return ONLY a JSON object with these fields:',
    '- kind: "word" for a single word, "phrase" for a multi-word expression/idiom, or "sentence" for a full clause/sentence.',
    '- translation: natural English translation.',
    '- lemma: dictionary base form in Spanish (for words/phrases; empty string for full sentences).',
    '- pos: concise part of speech (e.g., "noun", "verb", "adjective", "verb phrase", "idiom", or empty string for sentences).',
    '- note: optional very short usage/grammar/slang note in English (max ~12 words, or empty string).',
    '',
    `Spanish input: ${JSON.stringify(text)}`,
  ].join('\n');
}

function normalizeKind(value: unknown, text: string): ItemKind {
  if (value === 'word' || value === 'phrase' || value === 'sentence') return value;
  const wordCount = text.trim().split(/\s+/).length;
  if (wordCount === 1) return 'word';
  if (wordCount <= 4 && !/[.!?¿¡]/.test(text)) return 'phrase';
  return 'sentence';
}

function parseResult(json: unknown, text: string): TranslationResult {
  const parsed = json as Partial<Record<keyof TranslationResult, unknown>> | null;
  const field = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
  const result: TranslationResult = {
    kind: normalizeKind(parsed?.kind, text),
    translation: field(parsed?.translation),
    lemma: field(parsed?.lemma),
    pos: field(parsed?.pos),
    note: field(parsed?.note),
  };
  if (!result.translation) {
    throw new AiError('Translation was empty. Try regenerating.', 502);
  }
  return result;
}

export function translateText(text: string): Promise<TranslationResult> {
  return askAi(buildPrompt(text), (json) => parseResult(json, text), GEMINI_TIMEOUT_MS);
}
