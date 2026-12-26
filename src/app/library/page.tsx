'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Edit3, FolderPlus, Loader2, Play, Plus, Search, Trash2, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useVocab } from '@/components/VocabProvider';
import { getWordGroup, WORD_GROUP_NAMES, type WordGroup } from '@/lib/core';
import { isDue } from '@/lib/sm2';
import { getLearnedStatus } from '@/lib/text';
import { groupLibraryItems, paginateLibraryGroups } from '@/lib/grouping';
import type { ItemKind, LearnedStatus, VocabItem } from '@/types/vocab';

type StatusFilter = 'all' | 'due' | LearnedStatus;
const LIBRARY_PAGE_SIZE = 24;
/** Daily words and category words are each listed like a show of their own. */
const WORD_GROUPS = Object.keys(WORD_GROUP_NAMES) as WordGroup[];
const isWordGroup = (id: string) => WORD_GROUPS.includes(id as WordGroup);

export default function LibraryPage() {
  const {
    shows, episodes, items, reviewStateMap,
    createShow, renameShow, deleteShow,
    createEpisode, renameEpisode, deleteEpisode,
    updateItem, deleteItem,
  } = useVocab();

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ItemKind>('all');
  const [showFilter, setShowFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [requestedPage, setRequestedPage] = useState(1);
  const [manageOpen, setManageOpen] = useState(false);
  const [newShowName, setNewShowName] = useState('');
  const [newEpShowId, setNewEpShowId] = useState('');
  const [newEpLabel, setNewEpLabel] = useState('');
  const [renameTarget, setRenameTarget] = useState<{ kind: 'show' | 'episode'; id: string; value: string; } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'show' | 'episode'; id: string; name: string; } | null>(null);
  const [editingItem, setEditingItem] = useState<VocabItem | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Keeps the input responsive: the list catches up in an interruptible pass, so
  // typing does not block on filtering and re-rendering every card.
  const deferredQuery = useDeferredValue(query);

  // Lowercased search text per item. Rebuilt only when items change, so typing
  // does not re-join and re-lowercase every row on every keystroke.
  const searchIndex = useMemo(() => {
    const index = new Map<string, string>();
    for (const item of items) {
      index.set(
        item.id,
        [item.text, item.translation, item.lemma, item.context_sentence, ...item.tags]
          .join(' ')
          .toLowerCase(),
      );
    }
    return index;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const now = new Date();
    // Resolved once per filter run; the previous version rebuilt this Set for
    // every item considered.
    const showEpisodeIds = !['all', 'uncategorized', ...WORD_GROUPS].includes(showFilter)
      ? new Set(episodes.filter((e) => e.show_id === showFilter).map((e) => e.id))
      : null;
    return items.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (showEpisodeIds) {
        const matchesShow = item.show_id === showFilter || item.episodes_seen.some((epId) => showEpisodeIds.has(epId));
        if (!matchesShow) return false;
      } else if (showFilter === 'uncategorized') {
        if (item.show_id !== null || getWordGroup(item)) return false;
      } else if (isWordGroup(showFilter)) {
        if (getWordGroup(item) !== showFilter) return false;
      }
      if (statusFilter !== 'all') {
        const state = reviewStateMap.get(item.id);
        if (statusFilter === 'due') { if (!isDue(state, now)) return false; }
        else if (getLearnedStatus(state) !== statusFilter) return false;
      }
      if (q) {
        const haystack = searchIndex.get(item.id) ?? '';
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [deferredQuery, episodes, items, reviewStateMap, searchIndex, showFilter, statusFilter, typeFilter]);

  const groupedByShow = useMemo(
    () => {
      const groups = groupLibraryItems({ shows, episodes, items: filteredItems, showFilter });
      for (const id of WORD_GROUPS) {
        const groupItems = filteredItems.filter((item) => getWordGroup(item) === id);
        if (groupItems.length === 0) continue;
        groups.push({
          show: { id, user_id: '', name: WORD_GROUP_NAMES[id], created_at: '' },
          episodeGroups: [],
          noEpisodeItems: groupItems,
          totalShowCount: groupItems.length,
        });
      }
      return groups;
    },
    [episodes, filteredItems, showFilter, shows],
  );

  const uncategorizedItems = useMemo(() => showFilter === 'all' || showFilter === 'uncategorized' ? filteredItems.filter((i) => !i.show_id && !i.episode_id && i.episodes_seen.length === 0 && !getWordGroup(i)) : [], [filteredItems, showFilter]);

  const { groups: visibleGroups, uncategorizedItems: visibleUncategorizedItems, totalCards, pageCount, page } = useMemo(
    () => paginateLibraryGroups(groupedByShow, uncategorizedItems, requestedPage, LIBRARY_PAGE_SIZE),
    [groupedByShow, uncategorizedItems, requestedPage],
  );
  const firstCard = totalCards === 0 ? 0 : (page - 1) * LIBRARY_PAGE_SIZE + 1;
  const lastCard = Math.min(page * LIBRARY_PAGE_SIZE, totalCards);

  const goToPage = (next: number) => {
    setRequestedPage(next);
    window.scrollTo(0, 0);
  };

  /** Runs a change and reports a failure; true when it went through. */
  const attempt = async (change: () => Promise<unknown>, failure: string) => {
    setActionError(null);
    try {
      await change();
      return true;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : failure);
      return false;
    }
  };

  const errorNote = actionError && (
    <p role="alert" className="bg-red-500/10 border border-red-500/20 px-3 py-2 text-xs text-red-600 dark:text-red-400">{actionError}</p>
  );

  const closeDialog = () => {
    setRenameTarget(null);
    setDeleteTarget(null);
    setEditingItem(null);
    setActionError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setEditSaving(true);
    setActionError(null);
    try {
      await updateItem(editingItem.id, { text: editingItem.text, type: editingItem.type, translation: editingItem.translation, lemma: editingItem.lemma, pos: editingItem.pos, note: editingItem.note, context_sentence: editingItem.context_sentence, show_id: editingItem.show_id, episode_id: editingItem.episode_id, tags: editingItem.tags });
      setEditingItem(null);
    } catch (err) { setActionError(err instanceof Error ? err.message : 'Failed to update item.'); }
    finally { setEditSaving(false); }
  };

  const handleDeleteConfirmed = async (deleteItemsToo: boolean) => {
    if (!deleteTarget) return;
    setEditSaving(true);
    setActionError(null);
    try {
      if (deleteTarget.kind === 'show') { await deleteShow(deleteTarget.id, deleteItemsToo); }
      else { await deleteEpisode(deleteTarget.id, deleteItemsToo); }
      setDeleteTarget(null);
    } catch (err) { setActionError(err instanceof Error ? err.message : 'Delete failed.'); }
    finally { setEditSaving(false); }
  };

  return (
    <AppShell wide>
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-bold">
          Library <span className="ml-1 text-sm font-normal text-[var(--muted)]">{filteredItems.length}</span>
        </h1>
        <button type="button" onClick={() => setManageOpen((v) => !v)} aria-label="Manage shows" title="Manage shows" className="inline-flex h-8 w-8 items-center justify-center border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)] cursor-pointer">
          <FolderPlus className="h-3.5 w-3.5" />
        </button>
      </div>

      {errorNote}

      {manageOpen && (
        <section className="card-3d p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Shows & Episodes</h2>
            <button type="button" onClick={() => setManageOpen(false)} className="text-xs text-[var(--muted)] hover:text-[var(--text)]">Done</button>
          </div>
          <form onSubmit={async (e) => { e.preventDefault(); if (!newShowName.trim()) return; if (await attempt(() => createShow(newShowName), 'Could not add the show. Try again.')) setNewShowName(''); }} className="flex gap-2">
            <input type="text" value={newShowName} onChange={(e) => setNewShowName(e.target.value)} placeholder="New show" className="flex-1 border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            <button type="submit" className="bg-[var(--accent)] text-[var(--accent-fg)] px-3 py-2 text-xs font-semibold flex items-center gap-1 cursor-pointer"><Plus className="h-3.5 w-3.5" /> Add show</button>
          </form>
          {shows.length > 0 && (
            <form onSubmit={async (e) => { e.preventDefault(); const targetShow = newEpShowId || shows[0]?.id; if (!targetShow || !newEpLabel.trim()) return; if (await attempt(() => createEpisode(targetShow, newEpLabel), 'Could not add the episode. Try again.')) setNewEpLabel(''); }} className="flex flex-wrap gap-2">
              <select value={newEpShowId || shows[0]?.id || ''} onChange={(e) => setNewEpShowId(e.target.value)} className="border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
                {shows.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
              </select>
              <input type="text" value={newEpLabel} onChange={(e) => setNewEpLabel(e.target.value)} placeholder="Episode" className="flex-1 min-w-32 border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
              <button type="submit" className="bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold hover:bg-[var(--border)] flex items-center gap-1 cursor-pointer"><Plus className="h-3.5 w-3.5" /> Add episode</button>
            </form>
          )}
          <div className="space-y-2">
            {shows.map((show) => {
              const showEps = episodes.filter((e) => e.show_id === show.id);
              return (
                <div key={show.id} className="border border-[var(--border)] bg-[var(--bg)] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">{show.name}</span>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => setRenameTarget({ kind: 'show', id: show.id, value: show.name })} className="p-1 text-[var(--muted)] hover:text-[var(--text)]" aria-label={`Rename ${show.name}`}><Edit3 className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => setDeleteTarget({ kind: 'show', id: show.id, name: show.name })} className="p-1 text-[var(--muted)] hover:text-red-500" aria-label={`Delete ${show.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                  {showEps.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {showEps.map((ep) => (
                        <div key={ep.id} className="inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs">
                          <span>{ep.label}</span>
                          <button type="button" onClick={() => setRenameTarget({ kind: 'episode', id: ep.id, value: ep.label })} className="text-[var(--muted)] hover:text-[var(--text)]" aria-label={`Rename ${ep.label}`}><Edit3 className="h-3 w-3" /></button>
                          <button type="button" onClick={() => setDeleteTarget({ kind: 'episode', id: ep.id, name: `${show.name} · ${ep.label}` })} className="text-[var(--muted)] hover:text-red-500" aria-label={`Delete ${ep.label}`}><Trash2 className="h-3 w-3" /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="card-3d p-3.5 space-y-2.5">
        <div className="relative">
          <Search className="h-4 w-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setRequestedPage(1); }} aria-label="Search" className="w-full border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value as 'all' | ItemKind); setRequestedPage(1); }} className="border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs">
            <option value="all">Type</option>
            <option value="word">Words</option>
            <option value="phrase">Phrases</option>
            <option value="sentence">Sentences</option>
          </select>
          <select value={showFilter} onChange={(e) => { setShowFilter(e.target.value); setRequestedPage(1); }} className="border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs">
            <option value="all">Show</option>
            {shows.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
            {WORD_GROUPS.map((id) => (<option key={id} value={id}>{WORD_GROUP_NAMES[id]}</option>))}
            <option value="uncategorized">No show</option>
          </select>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as StatusFilter); setRequestedPage(1); }} className="border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs">
            <option value="all">Status</option>
            <option value="due">Due</option>
            <option value="new">New</option>
            <option value="learning">Learning</option>
            <option value="learned">Learned</option>
          </select>
        </div>
      </section>

      {totalCards > 0 && (
        <p className="text-xs text-[var(--muted)]" aria-live="polite">
          Showing {firstCard}–{lastCard} of {totalCards} cards
        </p>
      )}

      {/* Shows stack at full width and their words flow in columns, so a long
          show never leaves an empty column beside it. */}
      <div className="space-y-4">
        {visibleGroups.map(({ show, episodeGroups, noEpisodeItems, totalShowCount, totalGeneralCount }) => {
          if (totalShowCount === 0 && deferredQuery) return null;
          return (
            <section key={show.id} className="card-3d overflow-hidden shadow-sm">
              {/* Show Card Header */}
              <div className="flex items-center gap-2.5 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3">
                <Image
                  src="/video-player.png"
                  alt=""
                  width={24}
                  height={24}
                  className="h-6 w-6 shrink-0 object-contain dark:invert"
                />
                <h2 className="min-w-0 font-bold text-lg text-[var(--text)] truncate">{show.name}</h2>
                <span className="ml-auto shrink-0 text-xs text-[var(--muted)]">{totalShowCount}</span>
              </div>

              <div className="divide-y divide-[var(--border)]">
                {episodeGroups.map(({ episode, items: epItems, totalCount }) => {
                  if (epItems.length === 0) return null;
                  return (
                    <div key={episode.id} className="p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[var(--muted)]">{episode.label} · {totalCount}</span>
                        <Link href={`/review?scope=quiz&episodeId=${episode.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-text)] hover:underline">
                          <Play className="h-3 w-3" /> Quiz
                        </Link>
                      </div>
                      <ItemList items={epItems} reviewStateMap={reviewStateMap} onSelect={setEditingItem} />
                    </div>
                  );
                })}
                {noEpisodeItems.length > 0 && (
                  <div className="p-3.5 space-y-2">
                    {!isWordGroup(show.id) && (
                      <span className="text-xs font-semibold text-[var(--muted)]">General — {totalGeneralCount}</span>
                    )}
                    <ItemList items={noEpisodeItems} reviewStateMap={reviewStateMap} onSelect={setEditingItem} />
                  </div>
                )}
                {totalShowCount === 0 && (<p className="px-4 py-3 text-xs text-[var(--muted)]">Empty</p>)}
              </div>
            </section>
          );
        })}

        {visibleUncategorizedItems.length > 0 && (
          <section className="card-3d overflow-hidden">
            <div className="px-4 py-3 bg-[var(--surface-subtle)]">
              <h2 className="font-bold text-sm">Uncategorized <span className="font-normal text-[var(--muted)]">({uncategorizedItems.length})</span></h2>
            </div>
            <div className="p-3.5">
              <ItemList items={visibleUncategorizedItems} reviewStateMap={reviewStateMap} onSelect={setEditingItem} />
            </div>
          </section>
        )}

        {filteredItems.length === 0 && (
          <div className="border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--muted)]">No matches.</div>
        )}
      </div>

      {pageCount > 1 && (
        <nav className="flex items-center justify-center gap-3 py-2" aria-label="Library pages">
          <button type="button" disabled={page === 1} onClick={() => goToPage(page - 1)} className="border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed">Previous</button>
          <span className="text-sm text-[var(--muted)]">Page {page} of {pageCount}</span>
          <button type="button" disabled={page === pageCount} onClick={() => goToPage(page + 1)} className="border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed">Next</button>
        </nav>
      )}

      {renameTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={async (e) => { e.preventDefault(); if (!renameTarget.value.trim()) return; const { kind, id, value } = renameTarget; if (await attempt(() => (kind === 'show' ? renameShow(id, value) : renameEpisode(id, value)), 'Could not rename it. Try again.')) setRenameTarget(null); }} className="w-full max-w-sm card-3d p-5 space-y-3">
            <h3 className="text-sm font-bold">Rename {renameTarget.kind === 'show' ? 'show' : 'episode'}</h3>
            {errorNote}
            <input type="text" autoFocus value={renameTarget.value} onChange={(e) => setRenameTarget({ ...renameTarget, value: e.target.value })} className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={closeDialog} className="px-3 py-1.5 text-xs text-[var(--muted)]">Cancel</button>
              <button type="submit" className="bg-[var(--accent)] text-[var(--accent-fg)] px-3.5 py-1.5 text-xs font-semibold cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm card-3d p-5 space-y-3">
            <h3 className="text-sm font-bold">Delete &quot;{deleteTarget.name}&quot;?</h3>
            {errorNote}
            <p className="text-xs text-[var(--muted)]">Choose whether to keep its vocabulary items (moving them to Uncategorized) or delete them permanently.</p>
            <div className="flex flex-col gap-2 pt-1">
              <button type="button" disabled={editSaving} onClick={() => void handleDeleteConfirmed(false)} className="w-full border border-[var(--border)] bg-[var(--bg)] py-2 text-xs font-semibold hover:border-[var(--accent)] cursor-pointer">Delete {deleteTarget.kind} & keep items</button>
              <button type="button" disabled={editSaving} onClick={() => void handleDeleteConfirmed(true)} className="w-full bg-red-100 text-red-700 py-2 text-xs font-semibold hover:bg-red-200 cursor-pointer">Delete {deleteTarget.kind} & remove its items</button>
              <button type="button" onClick={closeDialog} className="w-full py-1.5 text-xs text-[var(--muted)]">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
          <form onSubmit={handleSaveEdit} className="w-full sm:max-w-md sm:card-3d bg-[var(--surface)] p-5 space-y-3 max-h-[88dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Edit item</h3>
              <button type="button" onClick={closeDialog} className="p-1 text-[var(--muted)]"><X className="h-4 w-4" /></button>
            </div>
            {errorNote}
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-[11px] text-[var(--muted)] mb-1">Spanish</label>
                <input type="text" required value={editingItem.text} onChange={(e) => setEditingItem({ ...editingItem, text: e.target.value })} className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--muted)] mb-1">Type</label>
                <select value={editingItem.type} onChange={(e) => setEditingItem({ ...editingItem, type: e.target.value as ItemKind })} className="w-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-sm">
                  <option value="word">Word</option>
                  <option value="phrase">Phrase</option>
                  <option value="sentence">Sentence</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[11px] text-[var(--muted)] mb-1">English translation</label>
              <input type="text" value={editingItem.translation} onChange={(e) => setEditingItem({ ...editingItem, translation: e.target.value })} className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-[var(--muted)] mb-1">Lemma</label>
                <input type="text" value={editingItem.lemma} onChange={(e) => setEditingItem({ ...editingItem, lemma: e.target.value })} className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--muted)] mb-1">Part of speech</label>
                <input type="text" value={editingItem.pos} onChange={(e) => setEditingItem({ ...editingItem, pos: e.target.value })} className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-[11px] text-[var(--muted)] mb-1">Note</label>
              <input type="text" value={editingItem.note} onChange={(e) => setEditingItem({ ...editingItem, note: e.target.value })} className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            </div>
            {editingItem.type !== 'sentence' && (
              <div>
                <label className="block text-[11px] text-[var(--muted)] mb-1">Context sentence</label>
                <input type="text" value={editingItem.context_sentence} onChange={(e) => setEditingItem({ ...editingItem, context_sentence: e.target.value })} className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
              </div>
            )}
            <div>
              <label className="block text-[11px] text-[var(--muted)] mb-1">Tags (comma-separated)</label>
              <input type="text" value={editingItem.tags.join(', ')} onChange={(e) => setEditingItem({ ...editingItem, tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} placeholder="verb, slang, food" className="w-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            </div>
            <div className="flex items-center justify-between pt-2">
              <button type="button" onClick={async () => { setEditSaving(true); const deleted = await attempt(() => deleteItem(editingItem.id), 'Could not delete it. Try again.'); setEditSaving(false); if (deleted) setEditingItem(null); }} className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
              <div className="flex gap-2">
                <button type="button" onClick={closeDialog} className="px-3 py-2 text-xs text-[var(--muted)]">Cancel</button>
                <button type="submit" disabled={editSaving} className="inline-flex items-center gap-1.5 bg-[var(--accent)] text-[var(--accent-fg)] px-4 py-2 text-xs font-semibold cursor-pointer">{editSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save changes</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}

// Memoized so a page render that leaves this list untouched (typing while the
// deferred query has not caught up, opening the edit sheet) skips every card.
const ItemList = React.memo(function ItemList({ items, reviewStateMap, onSelect }: { items: VocabItem[]; reviewStateMap: Map<string, { repetitions: number; interval_days: number }>; onSelect: (item: VocabItem) => void }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const status = getLearnedStatus(reviewStateMap.get(item.id));
        return (
          <li key={item.id}>
            <button type="button" onClick={() => onSelect(item)} className="w-full text-left border border-[var(--border)] bg-[var(--bg)] px-3 py-2 hover:border-[var(--accent)] transition-colors flex items-center justify-between gap-2 cursor-pointer">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm truncate">{item.text}</span>
                  {item.seen_count > 1 && (<span className="text-[10px] font-semibold text-[var(--muted)]">×{item.seen_count}</span>)}
                </div>
                <p className="text-xs text-[var(--muted)] truncate">{item.translation || '—'}</p>
              </div>
              <span className={`shrink-0 px-2 py-0.5 text-[10px] font-medium capitalize ${status === 'learned' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : status === 'learning' ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'bg-[var(--surface-subtle)] text-[var(--muted)]'}`}>{status}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
});
