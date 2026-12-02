import type { SupabaseClient } from '@supabase/supabase-js';
import { mergeImportData } from '@/lib/export';
import { createInitialReviewState } from '@/lib/sm2';
import { normalizeText } from '@/lib/text';
import type {
  Episode,
  ItemKind,
  ReviewState,
  Show,
  UserSettings,
  VocabExportPayload,
  VocabItem,
} from '@/types/vocab';

export type WorkspaceScope = 'recent' | 'full';

/** How many of the newest items the capture page renders. */
export const RECENT_ITEM_LIMIT = 10;

export interface WorkspaceData {
  shows: Show[];
  episodes: Episode[];
  items: VocabItem[];
  reviewStates: ReviewState[];
  settings: UserSettings;
}

export interface WorkspaceSnapshot extends WorkspaceData {
  /** Total items in the library, even when only the recent page was loaded. */
  itemCount: number;
  dueCount: number;
}

const SHOW_COLUMNS = 'id, user_id, name, created_at';
const EPISODE_COLUMNS = 'id, user_id, show_id, label, created_at';
const SETTINGS_COLUMNS =
  'user_id, current_show_id, current_episode_id, review_direction, accent_sensitive';

async function ensureSettings(
  supabase: SupabaseClient,
  userId: string,
  settings: UserSettings | null,
): Promise<UserSettings> {
  if (settings) return settings;

  const defaultSettings: UserSettings = {
    user_id: userId,
    current_show_id: null,
    current_episode_id: null,
    review_direction: 'es_en',
    accent_sensitive: false,
  };
  const { data, error } = await supabase
    .from('user_settings')
    .upsert(defaultSettings, { onConflict: 'user_id' })
    .select()
    .single();
  if (error) throw error;
  return data as UserSettings;
}

/**
 * Loads the slice of the workspace a route actually renders.
 *
 * `recent` (the capture page) needs the ten newest items plus two counts, so it
 * skips the items table scan and the review history entirely. `full` is for
 * library, review and settings, which filter, group or export every row — the
 * export in particular round-trips complete item rows, so items stay `*`.
 */
export async function fetchWorkspaceData(
  supabase: SupabaseClient,
  userId: string,
  scope: WorkspaceScope,
): Promise<WorkspaceSnapshot> {
  if (scope === 'recent') {
    // Items are due when their review state is missing or past due, matching
    // isDue(). Counting the not-yet-due states and subtracting them from the
    // item total covers both cases without listing every row.
    const notDueAt = new Date().toISOString();
    const [showsRes, episodesRes, settingsRes, itemsRes, countRes, notDueRes] =
      await Promise.all([
        supabase
          .from('shows')
          .select(SHOW_COLUMNS)
          .order('created_at', { ascending: true }),
        supabase
          .from('episodes')
          .select(EPISODE_COLUMNS)
          .order('created_at', { ascending: true }),
        supabase.from('user_settings').select(SETTINGS_COLUMNS).maybeSingle(),
        supabase
          .from('items')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(RECENT_ITEM_LIMIT),
        supabase.from('items').select('id', { count: 'exact', head: true }),
        supabase
          .from('review_states')
          .select('item_id', { count: 'exact', head: true })
          .gt('due_at', notDueAt),
      ]);

    if (showsRes.error) throw showsRes.error;
    if (episodesRes.error) throw episodesRes.error;
    if (itemsRes.error) throw itemsRes.error;
    if (countRes.error) throw countRes.error;
    if (notDueRes.error) throw notDueRes.error;
    if (settingsRes.error) throw settingsRes.error;

    const itemCount = countRes.count ?? 0;

    return {
      shows: (showsRes.data ?? []) as Show[],
      episodes: (episodesRes.data ?? []) as Episode[],
      items: (itemsRes.data ?? []) as VocabItem[],
      reviewStates: [],
      settings: await ensureSettings(
        supabase,
        userId,
        settingsRes.data as UserSettings | null,
      ),
      itemCount,
      dueCount: Math.max(0, itemCount - (notDueRes.count ?? 0)),
    };
  }

  const [showsRes, episodesRes, itemsRes, reviewsRes, settingsRes] =
    await Promise.all([
      supabase
        .from('shows')
        .select(SHOW_COLUMNS)
        .order('created_at', { ascending: true }),
      supabase
        .from('episodes')
        .select(EPISODE_COLUMNS)
        .order('created_at', { ascending: true }),
      supabase
        .from('items')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase.from('review_states').select('*'),
      supabase.from('user_settings').select(SETTINGS_COLUMNS).maybeSingle(),
    ]);

  if (showsRes.error) throw showsRes.error;
  if (episodesRes.error) throw episodesRes.error;
  if (itemsRes.error) throw itemsRes.error;
  if (reviewsRes.error) throw reviewsRes.error;
  if (settingsRes.error) throw settingsRes.error;

  const items = (itemsRes.data ?? []) as VocabItem[];
  const reviewStates = (reviewsRes.data ?? []) as ReviewState[];
  const nowMs = Date.now();
  const notDueIds = new Set(
    reviewStates
      .filter((state) => new Date(state.due_at).getTime() > nowMs)
      .map((state) => state.item_id),
  );

  return {
    shows: (showsRes.data ?? []) as Show[],
    episodes: (episodesRes.data ?? []) as Episode[],
    items,
    reviewStates,
    settings: await ensureSettings(
      supabase,
      userId,
      settingsRes.data as UserSettings | null,
    ),
    itemCount: items.length,
    dueCount: items.filter((item) => !notDueIds.has(item.id)).length,
  };
}

export interface SaveItemInput {
  type: ItemKind;
  text: string;
  lemma: string;
  translation: string;
  pos: string;
  note: string;
  contextSentence: string;
  showId: string | null;
  episodeId: string | null;
  tags?: string[];
}

export async function saveOrDedupeItem(
  supabase: SupabaseClient,
  userId: string,
  input: SaveItemInput,
): Promise<{
  item: VocabItem;
  reviewState: ReviewState | null;
  deduplicated: boolean;
}> {
  const cleanText = input.text.trim();
  const normalized = normalizeText(cleanText);
  if (!normalized) {
    throw new Error('Cannot save empty text.');
  }

  const { data: existing, error: lookupErr } = await supabase
    .from('items')
    .select('*')
    .eq('user_id', userId)
    .eq('normalized_text', normalized)
    .maybeSingle();

  if (lookupErr) throw lookupErr;

  if (existing) {
    const prev = existing as VocabItem;
    const episodesSeen = Array.from(
      new Set([
        ...(prev.episodes_seen ?? []),
        ...(input.episodeId ? [input.episodeId] : []),
      ]),
    );

    const { data: updated, error: updateErr } = await supabase
      .from('items')
      .update({
        seen_count: prev.seen_count + 1,
        episodes_seen: episodesSeen,
        translation: prev.translation || input.translation.trim(),
        lemma: prev.lemma || input.lemma.trim(),
        pos: prev.pos || input.pos.trim(),
        note: prev.note || input.note.trim(),
        context_sentence: prev.context_sentence || input.contextSentence.trim(),
        show_id: prev.show_id ?? input.showId,
        episode_id: prev.episode_id ?? input.episodeId,
      })
      .eq('id', prev.id)
      .select()
      .single();

    if (updateErr) throw updateErr;
    return {
      item: updated as VocabItem,
      reviewState: null,
      deduplicated: true,
    };
  }

  const { data: inserted, error: insertErr } = await supabase
    .from('items')
    .insert({
      user_id: userId,
      type: input.type,
      text: cleanText,
      normalized_text: normalized,
      lemma: input.lemma.trim(),
      translation: input.translation.trim(),
      pos: input.pos.trim(),
      note: input.note.trim(),
      context_sentence:
        input.type === 'sentence' ? '' : input.contextSentence.trim(),
      show_id: input.showId,
      episode_id: input.episodeId,
      episodes_seen: input.episodeId ? [input.episodeId] : [],
      seen_count: 1,
      tags: input.tags ?? [],
    })
    .select()
    .single();

  if (insertErr) throw insertErr;
  const createdItem = inserted as VocabItem;

  const initialReview = createInitialReviewState(createdItem.id, userId);
  const { data: createdReview, error: reviewErr } = await supabase
    .from('review_states')
    .insert(initialReview)
    .select()
    .single();

  if (reviewErr) throw reviewErr;

  return {
    item: createdItem,
    reviewState: createdReview as ReviewState,
    deduplicated: false,
  };
}

export async function deleteShowWithPolicy(
  supabase: SupabaseClient,
  showId: string,
  episodeIdsInShow: string[],
  items: VocabItem[],
  deleteItems: boolean,
): Promise<void> {
  const epSet = new Set(episodeIdsInShow);

  if (deleteItems) {
    const { error: delItemsErr } = await supabase
      .from('items')
      .delete()
      .eq('show_id', showId);
    if (delItemsErr) throw delItemsErr;
  }

  // Clean deleted episode references from remaining items
  const itemsNeedingPrune = items.filter(
    (item) =>
      (!deleteItems || item.show_id !== showId) &&
      (item.show_id === showId ||
        (item.episode_id && epSet.has(item.episode_id)) ||
        item.episodes_seen.some((epId) => epSet.has(epId))),
  );

  for (const item of itemsNeedingPrune) {
    const nextEpisodesSeen = item.episodes_seen.filter((id) => !epSet.has(id));
    const nextShowId = item.show_id === showId ? null : item.show_id;
    const nextEpisodeId =
      item.episode_id && epSet.has(item.episode_id) ? null : item.episode_id;

    const { error } = await supabase
      .from('items')
      .update({
        show_id: nextShowId,
        episode_id: nextEpisodeId,
        episodes_seen: nextEpisodesSeen,
      })
      .eq('id', item.id);
    if (error) throw error;
  }

  const { error: delShowErr } = await supabase
    .from('shows')
    .delete()
    .eq('id', showId);
  if (delShowErr) throw delShowErr;
}

export async function deleteEpisodeWithPolicy(
  supabase: SupabaseClient,
  episodeId: string,
  items: VocabItem[],
  deleteItems: boolean,
): Promise<void> {
  if (deleteItems) {
    const { error: delItemsErr } = await supabase
      .from('items')
      .delete()
      .eq('episode_id', episodeId);
    if (delItemsErr) throw delItemsErr;
  }

  const affectedItems = items.filter(
    (item) =>
      (!deleteItems || item.episode_id !== episodeId) &&
      (item.episode_id === episodeId ||
        item.episodes_seen.includes(episodeId)),
  );

  for (const item of affectedItems) {
    const nextEpisodesSeen = item.episodes_seen.filter(
      (id) => id !== episodeId,
    );
    const nextEpisodeId =
      item.episode_id === episodeId ? null : item.episode_id;
    const nextShowId = item.show_id;

    const { error } = await supabase
      .from('items')
      .update({
        show_id: nextShowId,
        episode_id: nextEpisodeId,
        episodes_seen: nextEpisodesSeen,
      })
      .eq('id', item.id);
    if (error) throw error;
  }

  const { error: delEpErr } = await supabase
    .from('episodes')
    .delete()
    .eq('id', episodeId);
  if (delEpErr) throw delEpErr;
}

export async function applyImportToSupabase(
  supabase: SupabaseClient,
  userId: string,
  payload: VocabExportPayload,
  current: WorkspaceData,
): Promise<void> {
  const merged = mergeImportData({
    userId,
    payload,
    existingShows: current.shows,
    existingEpisodes: current.episodes,
    existingItems: current.items,
    existingReviewStates: current.reviewStates,
  });

  if (merged.showsToUpsert.length > 0) {
    const { error } = await supabase
      .from('shows')
      .upsert(merged.showsToUpsert, { onConflict: 'id' });
    if (error) throw error;
  }

  if (merged.episodesToUpsert.length > 0) {
    const { error } = await supabase
      .from('episodes')
      .upsert(merged.episodesToUpsert, { onConflict: 'id' });
    if (error) throw error;
  }

  if (merged.itemsToUpsert.length > 0) {
    const { error } = await supabase
      .from('items')
      .upsert(merged.itemsToUpsert, { onConflict: 'id' });
    if (error) throw error;
  }

  if (merged.reviewStatesToUpsert.length > 0) {
    const { error } = await supabase
      .from('review_states')
      .upsert(merged.reviewStatesToUpsert, { onConflict: 'item_id' });
    if (error) throw error;
  }
}

export async function resetUserWorkspace(
  supabase: SupabaseClient,
  userId: string,
): Promise<void> {
  const { error: revErr } = await supabase
    .from('review_states')
    .delete()
    .eq('user_id', userId);
  if (revErr) throw revErr;

  const { error: itemsErr } = await supabase
    .from('items')
    .delete()
    .eq('user_id', userId);
  if (itemsErr) throw itemsErr;

  const { error: epErr } = await supabase
    .from('episodes')
    .delete()
    .eq('user_id', userId);
  if (epErr) throw epErr;

  const { error: showErr } = await supabase
    .from('shows')
    .delete()
    .eq('user_id', userId);
  if (showErr) throw showErr;

  const { error: setErr } = await supabase
    .from('user_settings')
    .update({ current_show_id: null, current_episode_id: null })
    .eq('user_id', userId);
  if (setErr) throw setErr;
}
