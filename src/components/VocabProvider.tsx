'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  applyImportToSupabase,
  deleteEpisodeWithPolicy,
  deleteShowWithPolicy,
  fetchWorkspaceData,
  resetUserWorkspace,
  saveOrDedupeItem,
  type SaveItemInput,
} from '@/lib/db';
import { clearLocalGrammar } from '@/lib/grammar-store';
import { applySm2, isDue } from '@/lib/sm2';
import { normalizeText } from '@/lib/text';
import type {
  Episode,
  ReviewRating,
  ReviewState,
  Show,
  UserSettings,
  VocabExportPayload,
  VocabItem,
} from '@/types/vocab';

/** Route changes revalidate silently at most this often. */
const REVALIDATE_AFTER_MS = 60_000;

interface VocabContextValue {
  userId: string | null;
  userEmail: string | null;
  loading: boolean;
  error: string | null;
  shows: Show[];
  episodes: Episode[];
  items: VocabItem[];
  /** Total library size. */
  itemCount: number;
  reviewStates: ReviewState[];
  reviewStateMap: Map<string, ReviewState>;
  dueCount: number;
  settings: UserSettings | null;
  refresh: () => Promise<void>;
  setSessionContext: (
    showId: string | null,
    episodeId: string | null,
  ) => Promise<void>;
  updateSettings: (
    patch: Partial<
      Pick<UserSettings, 'review_direction' | 'accent_sensitive'>
    >,
  ) => Promise<void>;
  createShow: (name: string) => Promise<Show>;
  renameShow: (showId: string, name: string) => Promise<void>;
  deleteShow: (showId: string, deleteItems: boolean) => Promise<void>;
  createEpisode: (showId: string, label: string) => Promise<Episode>;
  renameEpisode: (episodeId: string, label: string) => Promise<void>;
  deleteEpisode: (episodeId: string, deleteItems: boolean) => Promise<void>;
  saveItem: (
    input: Omit<SaveItemInput, 'showId' | 'episodeId'> & {
      showId?: string | null;
      episodeId?: string | null;
    },
  ) => Promise<{ item: VocabItem; deduplicated: boolean }>;
  updateItem: (
    itemId: string,
    patch: Partial<
      Pick<
        VocabItem,
        | 'text'
        | 'type'
        | 'translation'
        | 'lemma'
        | 'pos'
        | 'note'
        | 'context_sentence'
        | 'show_id'
        | 'episode_id'
        | 'tags'
      >
    >,
  ) => Promise<void>;
  deleteItem: (itemId: string) => Promise<void>;
  recordReview: (itemId: string, rating: ReviewRating) => Promise<ReviewState>;
  importJson: (payload: VocabExportPayload) => Promise<void>;
  resetAllData: () => Promise<void>;
  signOut: () => Promise<void>;
}

const VocabContext = createContext<VocabContextValue | null>(null);

export function VocabProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabaseRef = useRef<SupabaseClient | null>(null);
  const getSupabase = useCallback(() => {
    if (!supabaseRef.current) {
      supabaseRef.current = createClient();
    }
    return supabaseRef.current;
  }, []);

  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const currentUserIdRef = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);
  // Last successful fetch, for throttling the silent route-change revalidate.
  const lastFetchRef = useRef(0);
  const revalidatingRef = useRef(false);

  const [shows, setShows] = useState<Show[]>([]);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [items, setItems] = useState<VocabItem[]>([]);
  const [reviewStates, setReviewStates] = useState<ReviewState[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [itemCount, setItemCount] = useState(0);
  const [dueCount, setDueCount] = useState(0);

  // Stale-while-revalidate cache so a suspended PWA that reloads on resume
  // paints the last workspace instantly instead of a full-screen spinner.
  const CACHE_KEY = 'palabras:workspace:v1';
  const readCache = useCallback(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as {
        userId: string | null;
        userEmail: string | null;
        shows: Show[];
        episodes: Episode[];
        items: VocabItem[];
        reviewStates: ReviewState[];
        settings: UserSettings | null;
        itemCount: number;
        dueCount: number;
        ts: number;
      };
      // Stale after a day.
      if (!parsed.ts || Date.now() - parsed.ts > 24 * 60 * 60 * 1000) return null;
      return parsed;
    } catch {
      return null;
    }
  }, []);
  const writeCache = useCallback(
    (snapshot: {
      userId: string | null;
      userEmail: string | null;
      shows: Show[];
      episodes: Episode[];
      items: VocabItem[];
      reviewStates: ReviewState[];
      settings: UserSettings | null;
      itemCount: number;
      dueCount: number;
    }) => {
      if (typeof window === 'undefined') return;
      try {
        window.sessionStorage.setItem(
          CACHE_KEY,
          JSON.stringify({ ...snapshot, ts: Date.now() }),
        );
      } catch {
        // Quota or disabled storage: silently skip.
      }
    },
    [],
  );
  const clearCache = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.removeItem(CACHE_KEY);
    } catch {
      // Ignore.
    }
  }, []);

  const pathname = usePathname();

  const fetchAndSetWorkspace = useCallback(
    async () => {
      const supabase = getSupabase();
      const {
        data: { user },
        error: userErr,
      } = await supabase.auth.getUser();
      if (userErr) throw userErr;

      if (!user) {
        currentUserIdRef.current = null;
        setUserId(null);
        setUserEmail(null);
        setShows([]);
        setEpisodes([]);
        setItems([]);
        setReviewStates([]);
        setSettings(null);
        setItemCount(0);
        setDueCount(0);
        clearCache();
        return;
      }

      currentUserIdRef.current = user.id;
      setUserId(user.id);
      setUserEmail(user.email ?? null);

      const snapshot = await fetchWorkspaceData(supabase, user.id);
      setShows(snapshot.shows);
      setEpisodes(snapshot.episodes);
      setItems(snapshot.items);
      setReviewStates(snapshot.reviewStates);
      setSettings(snapshot.settings);
      setItemCount(snapshot.itemCount);
      setDueCount(snapshot.dueCount);
      lastFetchRef.current = Date.now();
      writeCache({
        userId: user.id,
        userEmail: user.email ?? null,
        shows: snapshot.shows,
        episodes: snapshot.episodes,
        items: snapshot.items,
        reviewStates: snapshot.reviewStates,
        settings: snapshot.settings,
        itemCount: snapshot.itemCount,
        dueCount: snapshot.dueCount,
      });
    },
    [clearCache, getSupabase, writeCache],
  );

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await fetchAndSetWorkspace();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load synced data.',
      );
    } finally {
      setLoading(false);
    }
  }, [fetchAndSetWorkspace]);

  useEffect(() => {
    let active = true;

    void (async () => {
      // Paint any cached workspace first so a resumed/reloaded PWA never
      // flashes the full-screen spinner; the fresh fetch updates it quietly.
      const cached = readCache();
      if (cached && active) {
        currentUserIdRef.current = cached.userId;
        setUserId(cached.userId);
        setUserEmail(cached.userEmail);
        setShows(cached.shows);
        setEpisodes(cached.episodes);
        setItems(cached.items);
        setReviewStates(cached.reviewStates);
        setSettings(cached.settings);
        setItemCount(cached.itemCount);
        setDueCount(cached.dueCount);
        hasLoadedRef.current = true;
        setLoading(false);
      }
      try {
        await fetchAndSetWorkspace();
        hasLoadedRef.current = true;
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Failed to load synced data.',
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();

    let unsubscribe: (() => void) | undefined;
    try {
      const supabase = getSupabase();
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, session) => {
        // SIGNED_IN can also fire when an existing session is confirmed after
        // returning to the app. Reload only when the account actually changes.
        if (event === 'SIGNED_IN' && session?.user) {
          if (currentUserIdRef.current !== session.user.id) {
            void loadWorkspace();
          }
        } else if (event === 'SIGNED_OUT') {
          currentUserIdRef.current = null;
          setUserId(null);
          setUserEmail(null);
          setShows([]);
          setEpisodes([]);
          setItems([]);
          setReviewStates([]);
          setSettings(null);
          setItemCount(0);
          setDueCount(0);
          clearCache();
          setLoading(false);
        }
      });
      unsubscribe = () => subscription.unsubscribe();
    } catch {
      // Missing env vars handled via fetchAndSetWorkspace error state
    }

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [clearCache, fetchAndSetWorkspace, getSupabase, loadWorkspace, readCache]);

  // Every route shares one in-memory workspace, so tab switches render
  // instantly from state. Mutations keep it fresh in place; this effect only
  // catches changes made on other devices, revalidating silently (no loading
  // screen) when the data is older than a minute.
  useEffect(() => {
    if (!hasLoadedRef.current) return;
    if (Date.now() - lastFetchRef.current < REVALIDATE_AFTER_MS) return;
    if (revalidatingRef.current) return;
    revalidatingRef.current = true;
    void fetchAndSetWorkspace()
      .catch(() => {
        // Keep showing the stale workspace; the next mutation or reload retries.
      })
      .finally(() => {
        revalidatingRef.current = false;
      });
  }, [fetchAndSetWorkspace, pathname]);

  const reviewStateMap = useMemo(
    () => new Map(reviewStates.map((s) => [s.item_id, s])),
    [reviewStates],
  );

  const setSessionContext = useCallback(
    async (showId: string | null, episodeId: string | null) => {
      if (!userId) return;
      const supabase = getSupabase();
      const { data, error: err } = await supabase
        .from('user_settings')
        .update({
          current_show_id: showId,
          current_episode_id: episodeId,
        })
        .eq('user_id', userId)
        .select()
        .single();
      if (err) throw err;
      setSettings(data as UserSettings);
    },
    [getSupabase, userId],
  );

  const updateSettings = useCallback(
    async (
      patch: Partial<
        Pick<UserSettings, 'review_direction' | 'accent_sensitive'>
      >,
    ) => {
      if (!userId) return;
      const supabase = getSupabase();
      const { data, error: err } = await supabase
        .from('user_settings')
        .update(patch)
        .eq('user_id', userId)
        .select()
        .single();
      if (err) throw err;
      setSettings(data as UserSettings);
    },
    [getSupabase, userId],
  );

  const createShow = useCallback(
    async (name: string) => {
      if (!userId) throw new Error('Not signed in.');
      const trimmed = name.trim();
      if (!trimmed) throw new Error('Show name cannot be empty.');
      const supabase = getSupabase();
      const { data, error: err } = await supabase
        .from('shows')
        .insert({ user_id: userId, name: trimmed })
        .select()
        .single();
      if (err) throw err;
      const created = data as Show;
      setShows((prev) => [...prev, created]);
      return created;
    },
    [getSupabase, userId],
  );

  const renameShow = useCallback(
    async (showId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) throw new Error('Show name cannot be empty.');
      const supabase = getSupabase();
      const { data, error: err } = await supabase
        .from('shows')
        .update({ name: trimmed })
        .eq('id', showId)
        .select()
        .single();
      if (err) throw err;
      const updated = data as Show;
      setShows((prev) => prev.map((s) => (s.id === showId ? updated : s)));
    },
    [getSupabase],
  );

  const deleteShow = useCallback(
    async (showId: string, deleteItems: boolean) => {
      const epsInShow = episodes
        .filter((e) => e.show_id === showId)
        .map((e) => e.id);
      await deleteShowWithPolicy(
        getSupabase(),
        showId,
        epsInShow,
        items,
        deleteItems,
      );
      if (settings?.current_show_id === showId) {
        await setSessionContext(null, null);
      }
      await loadWorkspace();
    },
    [episodes, getSupabase, items, loadWorkspace, setSessionContext, settings],
  );

  const createEpisode = useCallback(
    async (showId: string, label: string) => {
      if (!userId) throw new Error('Not signed in.');
      const trimmed = label.trim();
      if (!trimmed) throw new Error('Episode label cannot be empty.');
      const supabase = getSupabase();
      const { data, error: err } = await supabase
        .from('episodes')
        .insert({ user_id: userId, show_id: showId, label: trimmed })
        .select()
        .single();
      if (err) throw err;
      const created = data as Episode;
      setEpisodes((prev) => [...prev, created]);
      return created;
    },
    [getSupabase, userId],
  );

  const renameEpisode = useCallback(
    async (episodeId: string, label: string) => {
      const trimmed = label.trim();
      if (!trimmed) throw new Error('Episode label cannot be empty.');
      const supabase = getSupabase();
      const { data, error: err } = await supabase
        .from('episodes')
        .update({ label: trimmed })
        .eq('id', episodeId)
        .select()
        .single();
      if (err) throw err;
      const updated = data as Episode;
      setEpisodes((prev) =>
        prev.map((e) => (e.id === episodeId ? updated : e)),
      );
    },
    [getSupabase],
  );

  const deleteEpisode = useCallback(
    async (episodeId: string, deleteItems: boolean) => {
      await deleteEpisodeWithPolicy(getSupabase(), episodeId, items, deleteItems);
      if (settings?.current_episode_id === episodeId) {
        await setSessionContext(settings.current_show_id, null);
      }
      await loadWorkspace();
    },
    [getSupabase, items, loadWorkspace, setSessionContext, settings],
  );

  const saveItem = useCallback(
    async (
      input: Omit<SaveItemInput, 'showId' | 'episodeId'> & {
        showId?: string | null;
        episodeId?: string | null;
      },
    ) => {
      if (!userId) throw new Error('Not signed in.');
      const showId =
        input.showId !== undefined
          ? input.showId
          : (settings?.current_show_id ?? null);
      const episodeId =
        input.episodeId !== undefined
          ? input.episodeId
          : (settings?.current_episode_id ?? null);

      const res = await saveOrDedupeItem(getSupabase(), userId, {
        ...input,
        showId,
        episodeId,
      });

      setItems((prev) => {
        const exists = prev.some((i) => i.id === res.item.id);
        if (exists) {
          return prev.map((i) => (i.id === res.item.id ? res.item : i));
        }
        return [res.item, ...prev];
      });

      if (res.reviewState) {
        setReviewStates((prev) => [...prev, res.reviewState!]);
        setItemCount((count) => count + 1);
        // A new item is due immediately, unless it was saved as known.
        if (isDue(res.reviewState)) setDueCount((count) => count + 1);
      }

      return { item: res.item, deduplicated: res.deduplicated };
    },
    [getSupabase, settings, userId],
  );

  const updateItem = useCallback(
    async (
      itemId: string,
      patch: Partial<
        Pick<
          VocabItem,
          | 'text'
          | 'type'
          | 'translation'
          | 'lemma'
          | 'pos'
          | 'note'
          | 'context_sentence'
          | 'show_id'
          | 'episode_id'
          | 'tags'
        >
      >,
    ) => {
      const updatePayload: Record<string, unknown> = { ...patch };
      if (typeof patch.text === 'string') {
        updatePayload.text = patch.text.trim();
        updatePayload.normalized_text = normalizeText(patch.text);
      }

      const supabase = getSupabase();
      const { data, error: err } = await supabase
        .from('items')
        .update(updatePayload)
        .eq('id', itemId)
        .select()
        .single();
      if (err) throw err;
      const updated = data as VocabItem;
      setItems((prev) => prev.map((i) => (i.id === itemId ? updated : i)));
    },
    [getSupabase],
  );

  const deleteItem = useCallback(
    async (itemId: string) => {
      const wasDue = isDue(reviewStateMap.get(itemId));
      const supabase = getSupabase();
      const { error: err } = await supabase
        .from('items')
        .delete()
        .eq('id', itemId);
      if (err) throw err;
      setItems((prev) => prev.filter((i) => i.id !== itemId));
      setReviewStates((prev) => prev.filter((r) => r.item_id !== itemId));
      setItemCount((count) => Math.max(0, count - 1));
      if (wasDue) setDueCount((count) => Math.max(0, count - 1));
    },
    [getSupabase, reviewStateMap],
  );

  const recordReview = useCallback(
    async (itemId: string, rating: ReviewRating) => {
      if (!userId) throw new Error('Not signed in.');
      const wasDue = isDue(reviewStateMap.get(itemId));
      const current = reviewStateMap.get(itemId) ?? {
        item_id: itemId,
        user_id: userId,
        ease: 2.5,
        interval_days: 0,
        repetitions: 0,
        lapses: 0,
        due_at: new Date().toISOString(),
        last_reviewed_at: null,
      };
      const next = applySm2(current, rating);
      const supabase = getSupabase();
      const { data, error: err } = await supabase
        .from('review_states')
        .upsert(next, { onConflict: 'item_id' })
        .select()
        .single();
      if (err) throw err;
      const saved = data as ReviewState;
      setReviewStates((prev) => {
        const exists = prev.some((r) => r.item_id === itemId);
        if (exists) {
          return prev.map((r) => (r.item_id === itemId ? saved : r));
        }
        return [...prev, saved];
      });
      // Rating any card pushes it at least a day out, so it leaves the due pool.
      if (wasDue) setDueCount((count) => Math.max(0, count - 1));
      return saved;
    },
    [getSupabase, reviewStateMap, userId],
  );

  const importJson = useCallback(
    async (payload: VocabExportPayload) => {
      if (!userId || !settings) throw new Error('Not signed in.');
      await applyImportToSupabase(getSupabase(), userId, payload, {
        shows,
        episodes,
        items,
        reviewStates,
        settings,
      });
      await loadWorkspace();
    },
    [
      episodes,
      getSupabase,
      items,
      loadWorkspace,
      reviewStates,
      settings,
      userId,
      shows,
    ],
  );

  const resetAllData = useCallback(async () => {
    if (!userId) throw new Error('Not signed in.');
    await resetUserWorkspace(getSupabase(), userId);
    clearLocalGrammar(userId);
    clearCache();
    await loadWorkspace();
  }, [clearCache, getSupabase, loadWorkspace, userId]);

  const signOut = useCallback(async () => {
    await getSupabase().auth.signOut();
    currentUserIdRef.current = null;
    setUserId(null);
    setUserEmail(null);
    clearCache();
  }, [clearCache, getSupabase]);

  // Memoized so consumers only re-render when workspace state actually changes,
  // not on every provider render.
  const value = useMemo<VocabContextValue>(
    () => ({
      userId,
      userEmail,
      loading,
      error,
      shows,
      episodes,
      items,
      itemCount,
      reviewStates,
      reviewStateMap,
      dueCount,
      settings,
      refresh: loadWorkspace,
      setSessionContext,
      updateSettings,
      createShow,
      renameShow,
      deleteShow,
      createEpisode,
      renameEpisode,
      deleteEpisode,
      saveItem,
      updateItem,
      deleteItem,
      recordReview,
      importJson,
      resetAllData,
      signOut,
    }),
    [
      userId,
      userEmail,
      loading,
      error,
      shows,
      episodes,
      items,
      itemCount,
      reviewStates,
      reviewStateMap,
      dueCount,
      settings,
      loadWorkspace,
      setSessionContext,
      updateSettings,
      createShow,
      renameShow,
      deleteShow,
      createEpisode,
      renameEpisode,
      deleteEpisode,
      saveItem,
      updateItem,
      deleteItem,
      recordReview,
      importJson,
      resetAllData,
      signOut,
    ],
  );

  return (
    <VocabContext.Provider value={value}>{children}</VocabContext.Provider>
  );
}

export function useVocab(): VocabContextValue {
  const ctx = useContext(VocabContext);
  if (!ctx) {
    throw new Error('useVocab must be used within VocabProvider');
  }
  return ctx;
}
