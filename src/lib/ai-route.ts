import { NextResponse } from 'next/server';
import { AiError } from '@/lib/ai';
import { createClient } from '@/lib/supabase/server';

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

/** Signed-in, permitted and within the limit; otherwise the response to send. */
export async function rejectAiRequest(request: Request): Promise<NextResponse | null> {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    return NextResponse.json({ error: 'Authentication required. Please sign in.' }, { status: 401 });
  }
  if (!isAllowedEmail(user.email)) {
    return NextResponse.json({ error: 'This account is not permitted to use the AI features.' }, { status: 403 });
  }
  const forwardedFor = request.headers.get('x-forwarded-for') ?? '';
  if (!checkRateLimit(`${user.id}:${forwardedFor.split(',')[0].trim()}`)) {
    return NextResponse.json({ error: 'Too many requests right now. Please wait a moment.' }, { status: 429 });
  }
  return null;
}

export function aiErrorResponse(err: unknown): NextResponse {
  if (err instanceof AiError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  const message = err instanceof Error ? err.message : 'Unexpected error.';
  return NextResponse.json({ error: message }, { status: 500 });
}
