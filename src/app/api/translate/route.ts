import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { ItemKind, TranslationResult } from '@/types/vocab';

const MAX_INPUT_LENGTH = 300;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(key);
  if (!entry || entry.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) return false;
  entry.count += 1;
  return true;
}

function isAllowedEmail(email: string | undefined): boolean {
  const raw = process.env.ALLOWED_EMAILS?.trim();
  if (!raw) return true;
  if (!email) return false;
  const allowed = raw.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (allowed.length === 0) return true;
  return allowed.includes(email.toLowerCase());
}

function normalizeKind(value: unknown, text: string): ItemKind {
  if (value === 'word' || value === 'phrase' || value === 'sentence') return value;
  const wordCount = text.trim().split(/\s+/).length;
  if (wordCount === 1) return 'word';
  if (wordCount <= 4 && !/[.!?¿¡]/.test(text)) return 'phrase';
  return 'sentence';
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Authentication required. Please sign in.' }, { status: 401 });
    }

    if (!isAllowedEmail(user.email)) {
      return NextResponse.json({ error: 'This account is not permitted to use translation.' }, { status: 403 });
    }

    const body = (await request.json().catch(() => null)) as { text?: unknown } | null;
    const rawText = typeof body?.text === 'string' ? body.text.trim() : '';

    if (!rawText) {
      return NextResponse.json({ error: 'Please enter a Spanish word or sentence.' }, { status: 400 });
    }
    if (rawText.length > MAX_INPUT_LENGTH) {
      return NextResponse.json({ error: `Input must be ${MAX_INPUT_LENGTH} characters or fewer.` }, { status: 400 });
    }

    const forwardedFor = request.headers.get('x-forwarded-for') ?? '';
    const rateKey = `${user.id}:${forwardedFor.split(',')[0].trim()}`;
    if (!checkRateLimit(rateKey)) {
      return NextResponse.json({ error: 'Too many lookups right now. Please wait a moment.' }, { status: 429 });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'OPENROUTER_API_KEY is not configured on the server.' }, { status: 500 });
    }

    const model = process.env.OPENROUTER_MODEL || 'nvidia/nemotron-3.5-lightning:free';

    const prompt = [
      'You are a Spanish-to-English translator helping a learner watching Spanish TV series.',
      'Translate the Spanish input into natural English (handling informal dialogue, slang, and regional Spanish).',
      'Return ONLY a JSON object with these fields:',
      '- kind: "word" for a single word, "phrase" for a multi-word expression/idiom, or "sentence" for a full clause/sentence.',
      '- translation: natural English translation.',
      '- lemma: dictionary base form in Spanish (for words/phrases; empty string for full sentences).',
      '- pos: concise part of speech (e.g., "noun", "verb", "adjective", "verb phrase", "idiom", or empty string for sentences).',
      '- note: optional very short usage/grammar/slang note in English (max ~12 words, or empty string).',
      '',
      `Spanish input: ${JSON.stringify(rawText)}`,
    ].join('\n');

    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.2,
      }),
    });

    if (res.status === 429) {
      return NextResponse.json({ error: 'Rate limit reached. Please wait a moment.' }, { status: 429 });
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return NextResponse.json(
        { error: `Translation service error (${res.status}). ${errText.slice(0, 120)}`.trim() },
        { status: 502 },
      );
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const rawOutput = json.choices?.[0]?.message?.content ?? '';
    if (!rawOutput) {
      return NextResponse.json({ error: 'Translation service returned an empty response.' }, { status: 502 });
    }

    const parsed = JSON.parse(rawOutput) as Partial<TranslationResult>;
    const result: TranslationResult = {
      kind: normalizeKind(parsed.kind, rawText),
      translation: typeof parsed.translation === 'string' ? parsed.translation.trim() : '',
      lemma: typeof parsed.lemma === 'string' ? parsed.lemma.trim() : '',
      pos: typeof parsed.pos === 'string' ? parsed.pos.trim() : '',
      note: typeof parsed.note === 'string' ? parsed.note.trim() : '',
    };

    if (!result.translation) {
      return NextResponse.json({ error: 'Translation was empty. Try regenerating.' }, { status: 502 });
    }

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected translation error.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
