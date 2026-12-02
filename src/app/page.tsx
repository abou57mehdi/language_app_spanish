'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  BookmarkCheck,
  Check,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useVocab } from '@/components/VocabProvider';
import { RECENT_ITEM_LIMIT } from '@/lib/db';
import {
  getCachedTranslation,
  setCachedTranslation,
} from '@/lib/translation-cache';
import type { ItemKind, TranslationResult } from '@/types/vocab';

const MAX_LEN = 300;

export default function CapturePage() {
  const { items, itemCount, shows, episodes, saveItem } = useVocab();
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [inputText, setInputText] = useState('');
  const [translating, setTranslating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fromCache, setFromCache] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const [draft, setDraft] = useState<{
    sourceText: string;
    kind: ItemKind;
    translation: string;
    lemma: string;
    pos: string;
    note: string;
    contextSentence: string;
  } | null>(null);

  const showById = useMemo(() => new Map(shows.map((s) => [s.id, s.name])), [shows]);
  const episodeById = useMemo(() => new Map(episodes.map((e) => [e.id, e.label])), [episodes]);

  const runTranslate = async (bypassCache: boolean) => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    if (trimmed.length > MAX_LEN) {
      setTranslateError(`Keep input under ${MAX_LEN} characters.`);
      return;
    }
    setTranslateError(null);
    setStatusBanner(null);

    if (!bypassCache) {
      const cached = getCachedTranslation(trimmed);
      if (cached) {
        setFromCache(true);
        setDraft({ sourceText: trimmed, kind: cached.kind, translation: cached.translation, lemma: cached.lemma, pos: cached.pos, note: cached.note, contextSentence: '' });
        return;
      }
    }

    setTranslating(true);
    setFromCache(false);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed }),
      });
      const data = (await res.json()) as Partial<TranslationResult> & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Translation failed.');

      const result: TranslationResult = {
        kind: data.kind ?? 'word',
        translation: data.translation ?? '',
        lemma: data.lemma ?? '',
        pos: data.pos ?? '',
        note: data.note ?? '',
      };
      setCachedTranslation(trimmed, result);
      setDraft({ sourceText: trimmed, kind: result.kind, translation: result.translation, lemma: result.lemma, pos: result.pos, note: result.note, contextSentence: '' });
    } catch (err) {
      setTranslateError(err instanceof Error ? err.message : 'Translation failed.');
    } finally {
      setTranslating(false);
    }
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    setTranslateError(null);
    try {
      const { item, deduplicated } = await saveItem({
        type: draft.kind,
        text: draft.sourceText,
        translation: draft.translation,
        lemma: draft.lemma,
        pos: draft.pos,
        note: draft.note,
        contextSentence: draft.contextSentence,
      });
      setStatusBanner(
        deduplicated
          ? `Already in your library — "${item.text}" seen ×${item.seen_count}.`
          : `Saved "${item.text}".`,
      );
      setDraft(null);
      setInputText('');
      inputRef.current?.focus();
    } catch (err) {
      setTranslateError(err instanceof Error ? err.message : 'Failed to save item.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRaw = async () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      const guessedKind: ItemKind =
        trimmed.split(/\s+/).length === 1 ? 'word' : trimmed.split(/\s+/).length <= 4 ? 'phrase' : 'sentence';
      const { item, deduplicated } = await saveItem({ type: guessedKind, text: trimmed, translation: '', lemma: '', pos: '', note: '', contextSentence: '' });
      setStatusBanner(
        deduplicated
          ? `Already saved — "${item.text}" seen ×${item.seen_count}.`
          : `Saved "${item.text}" (translate later in Library).`,
      );
      setInputText('');
      setDraft(null);
      setTranslateError(null);
    } catch (err) {
      setTranslateError(err instanceof Error ? err.message : 'Failed to save item.');
    } finally {
      setSaving(false);
    }
  };

  const recentItems = items.slice(0, RECENT_ITEM_LIMIT);

  return (
    <AppShell>
      {/* Capture card */}
      <div
        className="rounded-2xl border p-5 space-y-4"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <form
          onSubmit={(e) => { e.preventDefault(); void runTranslate(false); }}
          className="space-y-3"
        >
          <div className="flex items-center justify-between">
            <label
              htmlFor="spanish-input"
              className="text-xs font-semibold uppercase tracking-widest"
              style={{ color: 'var(--muted)' }}
            >
              Spanish word or sentence
            </label>
            <span className="text-xs tabular-nums" style={{ color: 'var(--muted-light)' }}>
              {inputText.length}/{MAX_LEN}
            </span>
          </div>

          <textarea
            id="spanish-input"
            ref={inputRef}
            rows={2}
            maxLength={MAX_LEN}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void runTranslate(false);
              }
            }}
            placeholder="e.g. madrugar, tengo que irme…"
            className="w-full resize-none rounded-xl border px-4 py-3 text-base focus:outline-none"
            style={{
              background: 'var(--bg)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          />

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={translating || !inputText.trim()}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold disabled:opacity-40 cursor-pointer"
              style={{ background: 'var(--accent)', color: '#fff' }}
            >
              {translating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              {translating ? 'Translating…' : 'Translate'}
            </button>

            {inputText && (
              <button
                type="button"
                onClick={() => { setInputText(''); setDraft(null); setTranslateError(null); inputRef.current?.focus(); }}
                className="rounded-xl border px-4 py-2.5 text-sm font-medium cursor-pointer"
                style={{ borderColor: 'var(--border)', color: 'var(--muted)', background: 'var(--surface)' }}
              >
                Clear
              </button>
            )}
          </div>
        </form>

        {/* Error */}
        {translateError && (
          <div
            className="rounded-xl border p-3.5 space-y-2.5"
            style={{
              background: 'color-mix(in srgb, var(--accent) 6%, var(--surface))',
              borderColor: 'color-mix(in srgb, var(--accent) 25%, transparent)',
            }}
          >
            <p className="text-sm" style={{ color: 'var(--accent)' }}>{translateError}</p>
            {inputText.trim() && (
              <button
                type="button"
                onClick={handleSaveRaw}
                disabled={saving}
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)', background: 'var(--surface)' }}
              >
                Save raw Spanish anyway
              </button>
            )}
          </div>
        )}

        {/* Success banner */}
        {statusBanner && (
          <div
            className="flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium"
            style={{
              background: 'color-mix(in srgb, #4a9e6a 8%, var(--surface))',
              borderColor: 'color-mix(in srgb, #4a9e6a 25%, transparent)',
              color: '#2d7a4f',
            }}
          >
            <Check className="h-4 w-4 shrink-0" />
            <span>{statusBanner}</span>
          </div>
        )}

        {/* Translation draft */}
        {draft && (
          <div
            className="rounded-xl border p-4 space-y-3.5"
            style={{
              background: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
                  style={{ background: 'var(--accent)', color: '#fff' }}
                >
                  {draft.kind}
                </span>
                {draft.pos && (
                  <span
                    className="rounded-md border px-2 py-0.5 text-[11px]"
                    style={{ borderColor: 'var(--accent-border)', color: 'var(--muted)', background: 'var(--surface)' }}
                  >
                    {draft.pos}
                  </span>
                )}
                {draft.lemma && (
                  <span className="text-xs" style={{ color: 'var(--muted)' }}>
                    lemma: <strong style={{ color: 'var(--text)' }}>{draft.lemma}</strong>
                  </span>
                )}
                {fromCache && (
                  <span
                    className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium"
                    style={{ background: 'color-mix(in srgb, #d4a017 15%, transparent)', color: '#a07010' }}
                  >
                    <Zap className="h-3 w-3" /> Cached
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => void runTranslate(true)}
                disabled={translating}
                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer"
                style={{ borderColor: 'var(--accent-border)', color: 'var(--muted)', background: 'var(--surface)' }}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${translating ? 'animate-spin' : ''}`} />
                Regenerate
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-medium mb-1.5" style={{ color: 'var(--muted)' }}>
                English translation
              </label>
              <input
                type="text"
                value={draft.translation}
                onChange={(e) => setDraft({ ...draft, translation: e.target.value })}
                className="w-full rounded-xl border px-3.5 py-2.5 text-base font-semibold focus:outline-none"
                style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text)' }}
              />
            </div>

            {draft.note && (
              <div className="flex items-start gap-2 text-sm" style={{ color: 'var(--muted)' }}>
                <Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
                <span>{draft.note}</span>
              </div>
            )}

            {draft.kind !== 'sentence' && (
              <div>
                <label className="block text-[11px] font-medium mb-1.5" style={{ color: 'var(--muted)' }}>
                  Context sentence <span style={{ color: 'var(--muted-light)' }}>(optional, for fill-in-the-blank)</span>
                </label>
                <input
                  type="text"
                  value={draft.contextSentence}
                  onChange={(e) => setDraft({ ...draft, contextSentence: e.target.value })}
                  placeholder={`Sentence from the show with "${draft.sourceText}"`}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none"
                  style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text)' }}
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50 cursor-pointer"
              style={{ background: 'var(--accent)', color: '#fff' }}
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <BookmarkCheck className="h-4 w-4" />}
              {saving ? 'Saving…' : 'Save to library'}
            </button>
          </div>
        )}
      </div>

      {/* Recent items */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--muted)' }}>
            Recently saved ({itemCount} total)
          </span>
        </div>

        {recentItems.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed p-10 text-center text-sm"
            style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
          >
            No captured words yet. Type a Spanish word above to get started.
          </div>
        ) : (
          <ul className="space-y-1.5">
            {recentItems.map((item) => {
              const showName = item.show_id ? showById.get(item.show_id) : null;
              const epLabel = item.episode_id ? episodeById.get(item.episode_id) : null;
              return (
                <li
                  key={item.id}
                  className="rounded-xl border px-4 py-3 flex items-start justify-between gap-3"
                  style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm" style={{ color: 'var(--text)' }}>{item.text}</span>
                      {item.lemma && item.lemma.toLowerCase() !== item.text.toLowerCase() && (
                        <span className="text-xs" style={{ color: 'var(--muted)' }}>({item.lemma})</span>
                      )}
                      {item.seen_count > 1 && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{ background: 'var(--surface-subtle)', color: 'var(--muted)' }}
                        >
                          ×{item.seen_count}
                        </span>
                      )}
                    </div>
                    <p className="text-sm truncate mt-0.5" style={{ color: 'var(--muted)' }}>
                      {item.translation || 'Untranslated'}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-right" style={{ color: 'var(--muted-light)' }}>
                    {showName ? `${showName}${epLabel ? ` · ${epLabel}` : ''}` : 'Uncategorized'}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
