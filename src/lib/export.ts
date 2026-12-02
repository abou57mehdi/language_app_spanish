import { normalizeText } from './text';
import type {
  Episode,
  ReviewState,
  Show,
  UserSettings,
  VocabExportPayload,
  VocabItem,
} from '@/types/vocab';

export function buildExportPayload(params: {
  shows: Show[];
  episodes: Episode[];
  items: VocabItem[];
  reviewStates: ReviewState[];
  settings: UserSettings | null;
}): VocabExportPayload {
  const stripUserId = <T extends { user_id: string }>(
    row: T,
  ): Omit<T, 'user_id'> => {
    const { user_id: _ignored, ...rest } = row;
    void _ignored;
    return rest;
  };

  let sanitizedSettings: VocabExportPayload['user_settings'] = null;
  if (params.settings) {
    const {
      user_id: _u,
      updated_at: _upd,
      ...rest
    } = params.settings;
    void _u;
    void _upd;
    sanitizedSettings = rest;
  }

  return {
    version: 1,
    exported_at: new Date().toISOString(),
    shows: params.shows.map(stripUserId),
    episodes: params.episodes.map(stripUserId),
    items: params.items.map(stripUserId),
    review_states: params.reviewStates.map(stripUserId),
    user_settings: sanitizedSettings,
  };
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function buildAnkiCsv(
  items: VocabItem[],
  shows: Show[],
  episodes: Episode[],
): string {
  const showById = new Map(shows.map((s) => [s.id, s]));
  const episodeById = new Map(episodes.map((e) => [e.id, e]));

  const rows: string[] = [
    ['Front', 'Back', 'Tags'].map(escapeCsvCell).join(','),
  ];

  for (const item of items) {
    const front = item.text;
    const backParts = [item.translation];
    if (item.lemma && normalizeText(item.lemma) !== normalizeText(item.text)) {
      backParts.push(`Lemma: ${item.lemma}${item.pos ? ` (${item.pos})` : ''}`);
    } else if (item.pos) {
      backParts.push(`(${item.pos})`);
    }
    if (item.note) {
      backParts.push(item.note);
    }
    if (item.context_sentence) {
      backParts.push(`Context: ${item.context_sentence}`);
    }

    const tagSet = new Set<string>(item.tags.map((t) => t.replace(/\s+/g, '_')));
    const epIds =
      item.episodes_seen.length > 0
        ? item.episodes_seen
        : item.episode_id
          ? [item.episode_id]
          : [];

    for (const epId of epIds) {
      const ep = episodeById.get(epId);
      const show = ep ? showById.get(ep.show_id) : undefined;
      if (show && ep) {
        tagSet.add(
          `${show.name.replace(/\s+/g, '_')}::${ep.label.replace(/\s+/g, '_')}`,
        );
      }
    }
    if (tagSet.size === 0 && item.show_id) {
      const show = showById.get(item.show_id);
      if (show) tagSet.add(show.name.replace(/\s+/g, '_'));
    }

    rows.push(
      [
        escapeCsvCell(front),
        escapeCsvCell(backParts.filter(Boolean).join('\n')),
        escapeCsvCell(Array.from(tagSet).join(' ')),
      ].join(','),
    );
  }

  return rows.join('\r\n');
}

export interface MergeImportResult {
  showsToUpsert: Show[];
  episodesToUpsert: Episode[];
  itemsToUpsert: VocabItem[];
  reviewStatesToUpsert: ReviewState[];
}

export function mergeImportData(params: {
  userId: string;
  payload: VocabExportPayload;
  existingShows: Show[];
  existingEpisodes: Episode[];
  existingItems: VocabItem[];
  existingReviewStates: ReviewState[];
}): MergeImportResult {
  const { userId, payload } = params;

  const showIdMap = new Map<string, string>();
  const existingShowByName = new Map(
    params.existingShows.map((s) => [normalizeText(s.name), s]),
  );
  const showsToUpsert: Show[] = [];

  for (const rawShow of payload.shows ?? []) {
    const key = normalizeText(rawShow.name);
    const existing = existingShowByName.get(key);
    if (existing) {
      showIdMap.set(rawShow.id, existing.id);
    } else {
      const created: Show = {
        id: rawShow.id,
        user_id: userId,
        name: rawShow.name.trim(),
        created_at: rawShow.created_at || new Date().toISOString(),
      };
      showIdMap.set(rawShow.id, created.id);
      existingShowByName.set(key, created);
      showsToUpsert.push(created);
    }
  }

  const episodeIdMap = new Map<string, string>();
  const existingEpisodeByKey = new Map(
    params.existingEpisodes.map((e) => [
      `${e.show_id}::${normalizeText(e.label)}`,
      e,
    ]),
  );
  const episodesToUpsert: Episode[] = [];

  for (const rawEp of payload.episodes ?? []) {
    const mappedShowId = showIdMap.get(rawEp.show_id) ?? rawEp.show_id;
    const key = `${mappedShowId}::${normalizeText(rawEp.label)}`;
    const existing = existingEpisodeByKey.get(key);
    if (existing) {
      episodeIdMap.set(rawEp.id, existing.id);
    } else {
      const created: Episode = {
        id: rawEp.id,
        user_id: userId,
        show_id: mappedShowId,
        label: rawEp.label.trim(),
        created_at: rawEp.created_at || new Date().toISOString(),
      };
      episodeIdMap.set(rawEp.id, created.id);
      existingEpisodeByKey.set(key, created);
      episodesToUpsert.push(created);
    }
  }

  const itemIdMap = new Map<string, string>();
  const existingItemByNorm = new Map(
    params.existingItems.map((i) => [i.normalized_text, i]),
  );
  const itemsToUpsert: VocabItem[] = [];

  for (const rawItem of payload.items ?? []) {
    const norm = normalizeText(rawItem.normalized_text || rawItem.text);
    if (!norm) continue;

    const mappedShowId = rawItem.show_id
      ? (showIdMap.get(rawItem.show_id) ?? null)
      : null;
    const mappedEpisodeId = rawItem.episode_id
      ? (episodeIdMap.get(rawItem.episode_id) ?? null)
      : null;
    const mappedEpisodesSeen = Array.from(
      new Set(
        (rawItem.episodes_seen ?? [])
          .map((epId) => episodeIdMap.get(epId) ?? epId)
          .filter(Boolean),
      ),
    );

    const existing = existingItemByNorm.get(norm);
    if (existing) {
      itemIdMap.set(rawItem.id, existing.id);
      const mergedEpisodesSeen = Array.from(
        new Set([...existing.episodes_seen, ...mappedEpisodesSeen]),
      );
      const incomingNewer =
        new Date(rawItem.updated_at || 0).getTime() >
        new Date(existing.updated_at || 0).getTime();

      const merged: VocabItem = {
        ...existing,
        translation:
          (incomingNewer && rawItem.translation) || existing.translation,
        lemma: (incomingNewer && rawItem.lemma) || existing.lemma,
        pos: (incomingNewer && rawItem.pos) || existing.pos,
        note: (incomingNewer && rawItem.note) || existing.note,
        context_sentence:
          existing.context_sentence || rawItem.context_sentence || '',
        show_id: existing.show_id ?? mappedShowId,
        episode_id: existing.episode_id ?? mappedEpisodeId,
        episodes_seen: mergedEpisodesSeen,
        seen_count: Math.max(existing.seen_count, rawItem.seen_count || 1),
        tags: Array.from(
          new Set([...(existing.tags ?? []), ...(rawItem.tags ?? [])]),
        ),
        updated_at: new Date().toISOString(),
      };
      existingItemByNorm.set(norm, merged);
      itemsToUpsert.push(merged);
    } else {
      const created: VocabItem = {
        id: rawItem.id,
        user_id: userId,
        type: rawItem.type,
        text: rawItem.text.trim(),
        normalized_text: norm,
        lemma: rawItem.lemma ?? '',
        translation: rawItem.translation ?? '',
        pos: rawItem.pos ?? '',
        note: rawItem.note ?? '',
        context_sentence: rawItem.context_sentence ?? '',
        show_id: mappedShowId,
        episode_id: mappedEpisodeId,
        episodes_seen: mappedEpisodesSeen,
        seen_count: Math.max(1, rawItem.seen_count || 1),
        tags: rawItem.tags ?? [],
        created_at: rawItem.created_at || new Date().toISOString(),
        updated_at: rawItem.updated_at || new Date().toISOString(),
      };
      itemIdMap.set(rawItem.id, created.id);
      existingItemByNorm.set(norm, created);
      itemsToUpsert.push(created);
    }
  }

  const existingStateByItem = new Map(
    params.existingReviewStates.map((s) => [s.item_id, s]),
  );
  const reviewStatesToUpsert: ReviewState[] = [];

  for (const rawState of payload.review_states ?? []) {
    const mappedItemId = itemIdMap.get(rawState.item_id) ?? rawState.item_id;
    const existing = existingStateByItem.get(mappedItemId);
    if (!existing) {
      const created: ReviewState = {
        ...rawState,
        item_id: mappedItemId,
        user_id: userId,
      };
      existingStateByItem.set(mappedItemId, created);
      reviewStatesToUpsert.push(created);
    } else {
      const existingReviewed = existing.last_reviewed_at
        ? new Date(existing.last_reviewed_at).getTime()
        : 0;
      const incomingReviewed = rawState.last_reviewed_at
        ? new Date(rawState.last_reviewed_at).getTime()
        : 0;
      if (incomingReviewed > existingReviewed) {
        const updated: ReviewState = {
          ...rawState,
          item_id: mappedItemId,
          user_id: userId,
        };
        existingStateByItem.set(mappedItemId, updated);
        reviewStatesToUpsert.push(updated);
      }
    }
  }

  return {
    showsToUpsert,
    episodesToUpsert,
    itemsToUpsert,
    reviewStatesToUpsert,
  };
}
