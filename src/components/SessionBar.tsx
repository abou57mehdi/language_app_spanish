'use client';

import React, { useMemo, useState } from 'react';
import { ChevronDown, Film, Plus, X } from 'lucide-react';
import { useVocab } from '@/components/VocabProvider';

export function SessionBar() {
  const { shows, episodes, settings, setSessionContext, createShow, createEpisode } =
    useVocab();
  const [open, setOpen] = useState(false);
  const [selectedShowId, setSelectedShowId] = useState<string>('');
  const [newShowName, setNewShowName] = useState('');
  const [newEpisodeLabel, setNewEpisodeLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentShow = useMemo(
    () => shows.find((s) => s.id === settings?.current_show_id) ?? null,
    [shows, settings],
  );
  const currentEpisode = useMemo(
    () => episodes.find((e) => e.id === settings?.current_episode_id) ?? null,
    [episodes, settings],
  );

  const activeShowId = selectedShowId || currentShow?.id || '';
  const episodesForSelectedShow = useMemo(
    () => episodes.filter((e) => e.show_id === activeShowId),
    [episodes, activeShowId],
  );

  const handleOpen = () => {
    setSelectedShowId(currentShow?.id ?? '');
    setError(null);
    setOpen(true);
  };

  const handleCreateShow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShowName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const created = await createShow(newShowName);
      setSelectedShowId(created.id);
      setNewShowName('');
      await setSessionContext(created.id, null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create show.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateEpisode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShowId || !newEpisodeLabel.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const created = await createEpisode(activeShowId, newEpisodeLabel);
      setNewEpisodeLabel('');
      await setSessionContext(activeShowId, created.id);
      setOpen(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create episode.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSelectEpisode = async (showId: string, episodeId: string | null) => {
    setBusy(true);
    setError(null);
    try {
      await setSessionContext(showId, episodeId);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update session.');
    } finally {
      setBusy(false);
    }
  };

  const handleClear = async () => {
    setBusy(true);
    try {
      await setSessionContext(null, null);
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="w-full flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-left hover:border-[var(--accent)] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-7 w-7 shrink-0 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
            <Film className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-wider text-[var(--muted)] font-medium">
              Watching now
            </div>
            <div className="text-sm font-semibold truncate">
              {currentShow
                ? `${currentShow.name}${currentEpisode ? ` · ${currentEpisode.label}` : ' · No episode'}`
                : 'Uncategorized (tap to set show)'}
            </div>
          </div>
        </div>
        <ChevronDown className="h-4 w-4 shrink-0 text-[var(--muted)]" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
          <div className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 max-h-[85dvh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold">Current watching session</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-[var(--muted)] hover:bg-[var(--surface-subtle)]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <p className="mb-3 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
                {error}
              </p>
            )}

            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-[var(--muted)]">
                    1. Select or add a show
                  </span>
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={busy}
                    className="text-xs text-[var(--muted)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    Use Uncategorized
                  </button>
                </div>

                {shows.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {shows.map((show) => (
                      <button
                        key={show.id}
                        type="button"
                        onClick={() => setSelectedShowId(show.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                          activeShowId === show.id
                            ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                            : 'bg-[var(--bg)] border-[var(--border)] hover:border-[var(--accent)]'
                        }`}
                      >
                        {show.name}
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleCreateShow} className="flex gap-2">
                  <input
                    type="text"
                    value={newShowName}
                    onChange={(e) => setNewShowName(e.target.value)}
                    placeholder="New show (e.g. La Casa de Papel)"
                    className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    disabled={busy || !newShowName.trim()}
                    className="rounded-xl bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold hover:bg-[var(--border)] disabled:opacity-50 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </form>
              </div>

              {activeShowId && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-[var(--muted)]">
                      2. Select or add an episode
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSelectEpisode(activeShowId, null)}
                      className="text-xs text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      Save to show without episode
                    </button>
                  </div>

                  {episodesForSelectedShow.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {episodesForSelectedShow.map((ep) => {
                        const isCurrent =
                          currentEpisode?.id === ep.id &&
                          currentShow?.id === activeShowId;
                        return (
                          <button
                            key={ep.id}
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleSelectEpisode(activeShowId, ep.id)
                            }
                            className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                              isCurrent
                                ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                                : 'bg-[var(--bg)] border-[var(--border)] hover:border-[var(--accent)]'
                            }`}
                          >
                            {ep.label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <form onSubmit={handleCreateEpisode} className="flex gap-2">
                    <input
                      type="text"
                      value={newEpisodeLabel}
                      onChange={(e) => setNewEpisodeLabel(e.target.value)}
                      placeholder="New episode (e.g. S1E3)"
                      className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                    />
                    <button
                      type="submit"
                      disabled={busy || !newEpisodeLabel.trim()}
                      className="rounded-xl bg-[var(--accent)] text-white px-3 py-2 text-xs font-semibold hover:bg-[var(--accent-hover)] disabled:opacity-50 flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Start
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
