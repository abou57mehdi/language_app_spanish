import type { SupabaseClient } from '@supabase/supabase-js';
import type { GrammarState } from '@/lib/grammar';

const COLUMNS =
  'lesson_id, user_id, ease, interval_days, repetitions, lapses, due_at, last_reviewed_at';

export interface LocalGrammar {
  states: GrammarState[];
  /** Lessons whose latest result has not reached Supabase yet. */
  pending: string[];
}

const localKey = (userId: string | null) => `palabras:grammar:v1:${userId ?? 'local'}`;

export function readLocalGrammar(userId: string | null): LocalGrammar {
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(localKey(userId)) ?? 'null',
    ) as LocalGrammar | null;
    if (parsed && Array.isArray(parsed.states) && Array.isArray(parsed.pending)) {
      return parsed;
    }
  } catch {
    // Disabled or corrupt storage: start empty.
  }
  return { states: [], pending: [] };
}

export function writeLocalGrammar(userId: string | null, data: LocalGrammar): void {
  try {
    window.localStorage.setItem(localKey(userId), JSON.stringify(data));
  } catch {
    // Quota or disabled storage: Supabase still has the progress.
  }
}

export function clearLocalGrammar(userId: string | null): void {
  try {
    window.localStorage.removeItem(localKey(userId));
  } catch {
    // Ignore.
  }
}

/** True until the grammar_states part of supabase/schema.sql has been run. */
export function isMissingGrammarTable(error: { code?: string } | null): boolean {
  return error?.code === 'PGRST205' || error?.code === '42P01';
}

export async function fetchGrammarStates(
  supabase: SupabaseClient,
  userId: string,
): Promise<GrammarState[]> {
  const { data, error } = await supabase
    .from('grammar_states')
    .select(COLUMNS)
    .eq('user_id', userId);
  if (error) throw error;
  return (data ?? []) as GrammarState[];
}

export async function pushGrammarStates(
  supabase: SupabaseClient,
  states: GrammarState[],
): Promise<void> {
  if (states.length === 0) return;
  const { error } = await supabase
    .from('grammar_states')
    .upsert(states, { onConflict: 'user_id,lesson_id' });
  if (error) throw error;
}
