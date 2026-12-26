import test from 'node:test';
import assert from 'node:assert/strict';
import { groupLibraryItems, paginateLibraryGroups } from '../grouping';
import type { Episode, Show, VocabItem } from '../../types/vocab';

function makeShow(id: string, name = id): Show {
  return { id, user_id: 'u1', name, created_at: '2026-01-01T00:00:00Z' };
}

function makeEpisode(id: string, show_id: string, label = id): Episode {
  return { id, user_id: 'u1', show_id, label, created_at: '2026-01-01T00:00:00Z' };
}

function makeItem(id: string, overrides: Partial<VocabItem> = {}): VocabItem {
  return {
    id,
    user_id: 'u1',
    type: 'word',
    text: id,
    normalized_text: id,
    lemma: id,
    translation: '',
    pos: '',
    note: '',
    context_sentence: '',
    show_id: null,
    episode_id: null,
    episodes_seen: [],
    seen_count: 1,
    tags: [],
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function ids(items: VocabItem[]): string[] {
  return items.map((i) => i.id);
}

test('groupLibraryItems lists an item in every episode it was seen in but counts it once', () => {
  const shows = [makeShow('s1', 'Elite')];
  const episodes = [makeEpisode('e1', 's1', 'S1E1'), makeEpisode('e2', 's1', 'S1E2')];
  const items = [makeItem('a', { show_id: 's1', episode_id: 'e1', episodes_seen: ['e1', 'e2'] })];

  const [group] = groupLibraryItems({ shows, episodes, items, showFilter: 'all' });

  assert.equal(group.episodeGroups.length, 2);
  assert.deepEqual(ids(group.episodeGroups[0].items), ['a']);
  assert.deepEqual(ids(group.episodeGroups[1].items), ['a']);
  assert.equal(group.totalShowCount, 1);
});

test('groupLibraryItems does not duplicate an item whose episode_id is also in episodes_seen', () => {
  const shows = [makeShow('s1')];
  const episodes = [makeEpisode('e1', 's1')];
  const items = [makeItem('a', { show_id: 's1', episode_id: 'e1', episodes_seen: ['e1'] })];

  const [group] = groupLibraryItems({ shows, episodes, items, showFilter: 'all' });

  assert.deepEqual(ids(group.episodeGroups[0].items), ['a']);
  assert.equal(group.totalShowCount, 1);
});

test('groupLibraryItems puts episode-less items in the show General bucket and counts them', () => {
  const shows = [makeShow('s1')];
  const episodes = [makeEpisode('e1', 's1')];
  const items = [makeItem('a', { show_id: 's1' })];

  const [group] = groupLibraryItems({ shows, episodes, items, showFilter: 'all' });

  assert.deepEqual(ids(group.noEpisodeItems), ['a']);
  assert.deepEqual(group.episodeGroups[0].items, []);
  assert.equal(group.totalShowCount, 1);
});

test('groupLibraryItems keeps episodes with no items so their empty rows still render', () => {
  const shows = [makeShow('s1')];
  const episodes = [makeEpisode('e1', 's1'), makeEpisode('e2', 's1')];
  const items = [makeItem('a', { show_id: 's1', episode_id: 'e1', episodes_seen: ['e1'] })];

  const [group] = groupLibraryItems({ shows, episodes, items, showFilter: 'all' });

  assert.deepEqual(group.episodeGroups.map((g) => g.episode.id), ['e1', 'e2']);
  assert.deepEqual(group.episodeGroups[1].items, []);
  assert.equal(group.totalShowCount, 1);
});

test('groupLibraryItems header count equals the distinct items actually rendered', () => {
  const shows = [makeShow('s1'), makeShow('s2')];
  const episodes = [makeEpisode('e1', 's1'), makeEpisode('e2', 's1'), makeEpisode('e3', 's2')];
  const items = [
    makeItem('shared-track', { show_id: 's1', episode_id: 'e1', episodes_seen: ['e1', 'e2'] }),
    makeItem('general', { show_id: 's1' }),
    makeItem('other-show', { show_id: 's2', episode_id: 'e3', episodes_seen: ['e3'] }),
    makeItem('loose', { episodes_seen: [] }),
  ];

  const groups = groupLibraryItems({ shows, episodes, items, showFilter: 'all' });

  for (const group of groups) {
    const rendered = new Set<string>();
    for (const { items: epItems } of group.episodeGroups) {
      for (const item of epItems) rendered.add(item.id);
    }
    for (const item of group.noEpisodeItems) rendered.add(item.id);
    assert.equal(group.totalShowCount, rendered.size);
  }

  assert.equal(groups[0].totalShowCount, 2);
  assert.equal(groups[1].totalShowCount, 1);
  // A show-less, episode-less item belongs to Uncategorized, not to any show card.
  assert.ok(!groups.some((g) => g.noEpisodeItems.some((i) => i.id === 'loose')));
});

test('groupLibraryItems filters show cards by showFilter and returns none for uncategorized', () => {
  const shows = [makeShow('s1'), makeShow('s2')];
  const episodes = [makeEpisode('e1', 's1'), makeEpisode('e3', 's2')];
  const items = [
    makeItem('a', { show_id: 's1', episode_id: 'e1', episodes_seen: ['e1'] }),
    makeItem('b', { show_id: 's2', episode_id: 'e3', episodes_seen: ['e3'] }),
  ];

  const all = groupLibraryItems({ shows, episodes, items, showFilter: 'all' });
  assert.deepEqual(all.map((g) => g.show.id), ['s1', 's2']);

  const onlyS1 = groupLibraryItems({ shows, episodes, items, showFilter: 's1' });
  assert.deepEqual(onlyS1.map((g) => g.show.id), ['s1']);
  assert.equal(onlyS1[0].totalShowCount, 1);

  const uncategorized = groupLibraryItems({ shows, episodes, items, showFilter: 'uncategorized' });
  assert.deepEqual(uncategorized, []);
});

test('paginateLibraryGroups shows every card once across pages and keeps totals', () => {
  const items = Array.from({ length: 7 }, (_, i) =>
    makeItem(`i${i}`, i < 5 ? { show_id: 's1', episode_id: 'e1' } : { show_id: 's2' }),
  );
  const groups = groupLibraryItems({
    shows: [makeShow('s1'), makeShow('s2')],
    episodes: [makeEpisode('e1', 's1')],
    items,
    showFilter: 'all',
  });
  const loose = [makeItem('u1')];
  const seen: string[] = [];
  for (let page = 1; page <= 3; page++) {
    const res = paginateLibraryGroups(groups, loose, page, 3);
    assert.equal(res.pageCount, 3);
    assert.equal(res.totalCards, 8);
    for (const group of res.groups) {
      for (const ep of group.episodeGroups) {
        assert.equal(ep.totalCount, 5);
        seen.push(...ep.items.map((i) => i.id));
      }
      seen.push(...group.noEpisodeItems.map((i) => i.id));
    }
    seen.push(...res.uncategorizedItems.map((i) => i.id));
  }
  assert.deepEqual(seen, [...items, ...loose].map((i) => i.id));
  assert.equal(paginateLibraryGroups(groups, loose, 99, 3).page, 3);
});
