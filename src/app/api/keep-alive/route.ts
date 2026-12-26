import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Called daily by Vercel Cron (see vercel.json) so the free-tier Supabase
 * project keeps seeing database activity and is not paused.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return NextResponse.json({ error: 'Supabase is not configured' }, { status: 500 });
  }

  // No session here, so RLS returns zero rows. The query still reaches Postgres.
  const supabase = createClient(url, anonKey, { auth: { persistSession: false } });
  const { error } = await supabase.from('shows').select('id').limit(1);

  if (error) {
    console.error('Keep-alive query failed:', error.message);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
