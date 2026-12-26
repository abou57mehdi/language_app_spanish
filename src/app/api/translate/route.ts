import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { TranslationError, translateText } from '@/lib/translate';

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

    return NextResponse.json(await translateText(rawText));
  } catch (err) {
    if (err instanceof TranslationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : 'Unexpected translation error.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
