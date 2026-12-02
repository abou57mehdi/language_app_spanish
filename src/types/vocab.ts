export type ItemKind = 'word' | 'phrase' | 'sentence';

export type ReviewDirection = 'es_en' | 'en_es';

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export type LearnedStatus = 'new' | 'learning' | 'learned';

export interface Show {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
}

export interface Episode {
  id: string;
  user_id: string;
  show_id: string;
  label: string;
  created_at: string;
}

export interface VocabItem {
  id: string;
  user_id: string;
  type: ItemKind;
  text: string;
  normalized_text: string;
  lemma: string;
  translation: string;
  pos: string;
  note: string;
  context_sentence: string;
  show_id: string | null;
  episode_id: string | null;
  episodes_seen: string[];
  seen_count: number;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface ReviewState {
  item_id: string;
  user_id: string;
  ease: number;
  interval_days: number;
  repetitions: number;
  lapses: number;
  due_at: string;
  last_reviewed_at: string | null;
}

export interface UserSettings {
  user_id: string;
  current_show_id: string | null;
  current_episode_id: string | null;
  review_direction: ReviewDirection;
  accent_sensitive: boolean;
  updated_at?: string;
}

export interface TranslationResult {
  kind: ItemKind;
  translation: string;
  lemma: string;
  pos: string;
  note: string;
}

export interface VocabExportPayload {
  version: 1;
  exported_at: string;
  shows: Omit<Show, 'user_id'>[];
  episodes: Omit<Episode, 'user_id'>[];
  items: Omit<VocabItem, 'user_id'>[];
  review_states: Omit<ReviewState, 'user_id'>[];
  user_settings: Omit<UserSettings, 'user_id' | 'updated_at'> | null;
}
