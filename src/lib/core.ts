import { isDue } from './sm2';
import { normalizeText } from './text';
import type { CoreTopic } from './core-words';
import type { ItemKind, ReviewState, VocabItem } from '@/types/vocab';

export const CORE_DAILY_GOAL = 5;
/** With more reviews than this waiting, new words are paused. */
export const MAX_WAITING_REVIEWS = 30;

const CORE_TAG = 'core';
const KNOWN_TAG = 'known';

export interface CoreWord {
  /** Matches `normalized_text` of a saved item. */
  key: string;
  text: string;
  /** Empty when the word is not a noun. */
  article: string;
  type: ItemKind;
  pos: string;
  translation: string;
  example: string;
  exampleMeaning: string;
  topic: string;
  /** Suggested for a topic the learner chose, not from the built-in list. */
  custom?: boolean;
}

export function withArticle(word: Pick<CoreWord, 'article' | 'text'>): string {
  return word.article ? `${word.article} ${word.text}` : word.text;
}

export function parseCoreWords(topics: CoreTopic[]): CoreWord[] {
  return topics.flatMap((topic) =>
    topic.words.trim().split('\n').map((line): CoreWord => {
      const [word, translation, example, exampleMeaning] = line.split('|');
      const noun = word.match(/^(el|la|los|las) (.+)$/);
      const text = noun ? noun[2] : word;
      return {
        key: normalizeText(text),
        text,
        article: noun ? noun[1] : '',
        type: text.includes(' ') ? 'phrase' : 'word',
        pos: noun ? 'noun' : topic.pos,
        translation,
        example,
        exampleMeaning,
        topic: topic.title,
      };
    }),
  );
}

/** What a core word looks like as a library item. */
export function coreItemInput(word: CoreWord, known: boolean) {
  return {
    type: word.type,
    text: word.text,
    lemma: '',
    translation: word.translation,
    pos: word.pos,
    note: word.article
      ? `${withArticle(word)} · ${word.exampleMeaning}`
      : word.exampleMeaning,
    contextSentence: word.example,
    showId: null,
    episodeId: null,
    tags: [
      CORE_TAG,
      ...(word.custom ? [`topic:${word.topic}`] : []),
      ...(known ? [KNOWN_TAG] : []),
    ],
    known,
  };
}

type TaggedItem = Pick<
  VocabItem,
  'tags' | 'show_id' | 'episode_id' | 'episodes_seen' | 'created_at'
>;

/** A core word that has not turned up in a show yet. */
export function isLooseCoreItem(item: TaggedItem): boolean {
  return (
    item.tags.includes(CORE_TAG) &&
    !item.show_id &&
    !item.episode_id &&
    item.episodes_seen.length === 0
  );
}

/** Core words started today. Words marked as known do not use up the daily goal. */
export function coreItemsToday<T extends TaggedItem>(items: T[], now: Date = new Date()): T[] {
  const today = now.toDateString();
  return items.filter(
    (item) =>
      item.tags.includes(CORE_TAG) &&
      !item.tags.includes(KNOWN_TAG) &&
      new Date(item.created_at).toDateString() === today,
  );
}

/** The next word follows from the library itself, so every device agrees on it. */
export function getCoreProgress(
  words: CoreWord[],
  items: VocabItem[],
  states: Map<string, ReviewState>,
  now: Date = new Date(),
) {
  const saved = new Set(items.map((item) => item.normalized_text));
  const remaining = words.filter((word) => !saved.has(word.key));
  const today = coreItemsToday(items, now);
  const todayIds = new Set(today.map((item) => item.id));
  const waiting = items.filter(
    (item) => !todayIds.has(item.id) && isDue(states.get(item.id), now),
  ).length;
  return {
    next: remaining[0] as CoreWord | undefined,
    covered: words.length - remaining.length,
    today,
    waiting,
    goalReached: today.length >= CORE_DAILY_GOAL,
    // Never stops halfway through a day's words.
    paused: today.length === 0 && waiting > MAX_WAITING_REVIEWS,
  };
}
