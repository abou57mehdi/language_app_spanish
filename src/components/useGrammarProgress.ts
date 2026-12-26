'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { mergeGrammarStates, scheduleLesson, type GrammarState } from '@/lib/grammar';
import {
  fetchGrammarStates,
  pushGrammarStates,
  readLocalGrammar,
  writeLocalGrammar,
} from '@/lib/grammar-store';
import type { ReviewRating } from '@/types/vocab';

/**
 * Lesson progress. Results are written to this device first and then synced,
 * so a missing table or a dropped connection never loses a finished lesson.
 */
export function useGrammarProgress(userId: string | null) {
  const [states, setStates] = useState<GrammarState[]>([]);
  const [ready, setReady] = useState(false);
  const [syncFailed, setSyncFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      await Promise.resolve();
      if (!active) return;
      setStates(readLocalGrammar(userId).states);
      setReady(true);
      if (!userId) return;
      try {
        const supabase = createClient();
        const remote = await fetchGrammarStates(supabase, userId);
        if (!active) return;
        // Re-read: a lesson may have been finished while the request was open.
        const local = readLocalGrammar(userId);
        const merged = mergeGrammarStates(remote, local.states, local.pending);
        writeLocalGrammar(userId, {
          states: merged.states,
          pending: merged.toPush.map((s) => s.lesson_id),
        });
        setStates(merged.states);
        await pushGrammarStates(supabase, merged.toPush);
        const latest = readLocalGrammar(userId);
        const isPushed = (id: string) =>
          merged.toPush.some(
            (p) =>
              p.lesson_id === id &&
              latest.states.some(
                (s) => s.lesson_id === id && s.last_reviewed_at === p.last_reviewed_at,
              ),
          );
        writeLocalGrammar(userId, {
          states: latest.states,
          pending: latest.pending.filter((id) => !isPushed(id)),
        });
        if (active) setSyncFailed(false);
      } catch {
        if (active) setSyncFailed(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  const stateMap = useMemo(
    () => new Map(states.map((s) => [s.lesson_id, s])),
    [states],
  );

  const recordLesson = useCallback(
    async (lessonId: string, rating: ReviewRating): Promise<GrammarState> => {
      const local = readLocalGrammar(userId);
      const current = local.states.find((s) => s.lesson_id === lessonId);
      const next = scheduleLesson(current, lessonId, userId ?? 'local', rating);
      if (next === current) return next;

      const nextStates = [...local.states.filter((s) => s.lesson_id !== lessonId), next];
      const others = local.pending.filter((id) => id !== lessonId);
      writeLocalGrammar(userId, { states: nextStates, pending: [...others, lessonId] });
      setStates(nextStates);

      if (userId) {
        try {
          await pushGrammarStates(createClient(), [next]);
          const latest = readLocalGrammar(userId);
          writeLocalGrammar(userId, {
            states: latest.states,
            pending: latest.pending.filter((id) => id !== lessonId),
          });
          setSyncFailed(false);
        } catch {
          setSyncFailed(true);
        }
      }
      return next;
    },
    [userId],
  );

  return { stateMap, ready, syncFailed, recordLesson };
}
