import type { SupabaseClient } from '@supabase/supabase-js';
import type { CoreWord } from '@/lib/core';

/** A suggested word. Early versions let the learner refuse some; those stay hidden. */
export interface TopicWord extends CoreWord {
  refused: boolean;
}

interface TopicRow {
  key: string;
  topic: string;
  word: string;
  article: string;
  pos: string;
  translation: string;
  example: string;
  example_meaning: string;
  refused: boolean;
}

const COLUMNS =
  'key, topic, word, article, pos, translation, example, example_meaning, refused';

export async function fetchTopicWords(
  supabase: SupabaseClient,
  userId: string,
): Promise<TopicWord[]> {
  const { data, error } = await supabase
    .from('topic_words')
    .select(COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return ((data ?? []) as TopicRow[]).map((row) => ({
    key: row.key,
    text: row.word,
    article: row.article,
    type: row.word.includes(' ') ? 'phrase' : 'word',
    pos: row.pos,
    translation: row.translation,
    example: row.example,
    exampleMeaning: row.example_meaning,
    topic: row.topic,
    custom: true,
    refused: row.refused,
  }));
}

export async function insertTopicWords(
  supabase: SupabaseClient,
  userId: string,
  words: TopicWord[],
): Promise<void> {
  const start = Date.now();
  const rows = words.map((word, index) => ({
    user_id: userId,
    key: word.key,
    topic: word.topic,
    word: word.text,
    article: word.article,
    pos: word.pos,
    translation: word.translation,
    example: word.example,
    example_meaning: word.exampleMeaning,
    refused: word.refused,
    // One millisecond apart, so the most useful words stay first.
    created_at: new Date(start + index).toISOString(),
  }));
  const { error } = await supabase
    .from('topic_words')
    .upsert(rows, { onConflict: 'user_id,key', ignoreDuplicates: true });
  if (error) throw error;
}
