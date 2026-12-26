'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { isMissingTable } from '@/lib/grammar-store';
import { fetchTopicWords, insertTopicWords, type TopicWord } from '@/lib/topic-store';

/** Words suggested for the learner's own topics, oldest first. */
export function useTopicWords(userId: string | null) {
  const [words, setWords] = useState<TopicWord[]>([]);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<'missing-table' | 'offline' | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    void (async () => {
      try {
        const loaded = await fetchTopicWords(createClient(), userId);
        if (active) setWords(loaded);
      } catch (err) {
        if (active) {
          setProblem(isMissingTable(err as { code?: string }) ? 'missing-table' : 'offline');
        }
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  const add = useCallback(
    async (added: TopicWord[]) => {
      if (!userId) throw new Error('Not signed in.');
      await insertTopicWords(createClient(), userId, added);
      setWords((prev) => [...prev, ...added]);
    },
    [userId],
  );

  return { words, ready, problem, add };
}
