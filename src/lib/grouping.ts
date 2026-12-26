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

export interface PaginatedLibraryShowGroup extends LibraryShowGroup {
  episodeGroups: (LibraryEpisodeGroup & { totalCount: number })[];
  totalGeneralCount: number;
}

/** Paginate rendered cards, including repeated appearances across episodes. */
export function paginateLibraryGroups(
  groups: LibraryShowGroup[],
  uncategorizedItems: VocabItem[],
  requestedPage: number,
  pageSize: number,
): {
  groups: PaginatedLibraryShowGroup[];
  uncategorizedItems: VocabItem[];
  totalCards: number;
  pageCount: number;
  page: number;
} {
  const totalCards = groups.reduce(
    (sum, group) =>
      sum + group.noEpisodeItems.length +
      group.episodeGroups.reduce((episodeSum, episode) => episodeSum + episode.items.length, 0),
    uncategorizedItems.length,
  );
  const pageCount = Math.max(1, Math.ceil(totalCards / pageSize));
  const page = Math.min(Math.max(1, requestedPage), pageCount);
  const first = (page - 1) * pageSize;
  const last = first + pageSize;
  let cursor = 0;

  const takePage = (items: VocabItem[]): VocabItem[] => {
    const start = Math.max(0, first - cursor);
    const end = Math.min(items.length, last - cursor);
    cursor += items.length;
    return items.slice(start, end);
  };

  const pageGroups = groups
    .map((group) => {
      const episodeGroups = group.episodeGroups.map((episode) => ({
        ...episode,
        totalCount: episode.items.length,
        items: takePage(episode.items),
      }));
      const noEpisodeItems = takePage(group.noEpisodeItems);
      return {
        ...group,
        episodeGroups,
        noEpisodeItems,
        totalGeneralCount: group.noEpisodeItems.length,
      };
    })
    .filter((group) =>
      group.noEpisodeItems.length > 0 ||
      group.episodeGroups.some((episode) => episode.items.length > 0),
    );

  return {
    groups: pageGroups,
    uncategorizedItems: takePage(uncategorizedItems),
    totalCards,
    pageCount,
    page,
  };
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
