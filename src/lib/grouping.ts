import type { Episode, Show, VocabItem } from '../types/vocab';

export interface LibraryEpisodeGroup {
  episode: Episode;
  items: VocabItem[];
}

export interface LibraryShowGroup {
  show: Show;
  episodeGroups: LibraryEpisodeGroup[];
  noEpisodeItems: VocabItem[];
  totalShowCount: number;
}

export interface GroupLibraryItemsArgs {
  shows: Show[];
  episodes: Episode[];
  items: VocabItem[];
  showFilter: string;
}

/**
 * Groups already-filtered library items under their show and episode.
 *
 * Items are bucketed by episode in a single pass, so this is O(items + episodes)
 * rather than rescanning every item for every episode of every show.
 */
export function groupLibraryItems({
  shows,
  episodes,
  items,
  showFilter,
}: GroupLibraryItemsArgs): LibraryShowGroup[] {
  const itemsByEpisode = new Map<string, VocabItem[]>();
  const itemsWithoutEpisode: VocabItem[] = [];

  for (const item of items) {
    const episodeIds = new Set(item.episodes_seen);
    if (item.episode_id) episodeIds.add(item.episode_id);
    for (const episodeId of episodeIds) {
      const bucket = itemsByEpisode.get(episodeId);
      if (bucket) bucket.push(item);
      else itemsByEpisode.set(episodeId, [item]);
    }
    if (!item.episode_id && item.episodes_seen.length === 0) {
      itemsWithoutEpisode.push(item);
    }
  }

  return shows
    .filter((s) => showFilter === 'all' || showFilter === s.id)
    .map((show) => {
      const episodeGroups = episodes
        .filter((e) => e.show_id === show.id)
        .map((ep) => ({ episode: ep, items: itemsByEpisode.get(ep.id) ?? [] }));
      const noEpisodeItems = itemsWithoutEpisode.filter((i) => i.show_id === show.id);
      const showItemIds = new Set<string>();
      for (const { items: epItems } of episodeGroups) {
        for (const item of epItems) showItemIds.add(item.id);
      }
      for (const item of noEpisodeItems) showItemIds.add(item.id);
      return { show, episodeGroups, noEpisodeItems, totalShowCount: showItemIds.size };
    });
}
