'use client';

import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Download,
  LogOut,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useVocab } from '@/components/VocabProvider';
import { buildAnkiCsv, buildExportPayload } from '@/lib/export';
import { clearTranslationCache } from '@/lib/translation-cache';
import type { VocabExportPayload } from '@/types/vocab';

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function SettingsPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    userEmail,
    shows,
    episodes,
    items,
    reviewStates,
    settings,
    updateSettings,
    importJson,
    resetAllData,
    signOut,
  } = useVocab();

  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);

  const dateStamp = new Date().toISOString().slice(0, 10);

  const handleExportJson = () => {
    const payload = buildExportPayload({
      shows,
      episodes,
      items,
      reviewStates,
      settings,
    });
    downloadTextFile(
      `palabras-backup-${dateStamp}.json`,
      JSON.stringify(payload, null, 2),
      'application/json',
    );
    setMessage('Exported JSON backup.');
    setError(null);
  };

  const handleExportCsv = () => {
    const csv = buildAnkiCsv(items, shows, episodes);
    downloadTextFile(
      `palabras-anki-${dateStamp}.csv`,
      csv,
      'text/csv;charset=utf-8',
    );
    setMessage('Exported Anki CSV.');
    setError(null);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as VocabExportPayload;
      if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.items)) {
        throw new Error('Invalid Palabras JSON backup file.');
      }
      await importJson(parsed);
      setMessage(
        `Imported & merged ${parsed.items.length} items into your synced library.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleReset = async () => {
    setBusy(true);
    setError(null);
    try {
      await resetAllData();
      clearTranslationCache();
      setConfirmReset(false);
      setMessage('All vocabulary, shows, and review history deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login');
    router.refresh();
  };

  return (
    <AppShell hideSessionBar>
      <h1 className="text-lg font-bold">Settings</h1>

      {message && (
        <p className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded-xl bg-red-500/10 border border-red-500/25 px-3 py-2 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {/* Account */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs text-[var(--muted)]">Signed in as</div>
          <div className="text-sm font-semibold truncate">
            {userEmail ?? 'Unknown user'}
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold hover:border-[var(--accent)] cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </section>

      {/* Review preferences */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-4">
        <h2 className="text-sm font-bold">Review preferences</h2>

        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium">Flashcard direction</div>
            <div className="text-xs text-[var(--muted)]">
              Spanish → English or reverse
            </div>
          </div>
          <select
            value={settings?.review_direction ?? 'es_en'}
            onChange={(e) =>
              void updateSettings({
                review_direction: e.target.value as 'es_en' | 'en_es',
              })
            }
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold"
          >
            <option value="es_en">ES → EN</option>
            <option value="en_es">EN → ES</option>
          </select>
        </div>

        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <div>
            <div className="text-sm font-medium">
              Accent-sensitive fill-in-the-blank
            </div>
            <div className="text-xs text-[var(--muted)]">
              Require exact Spanish accents (á, é, í, ó, ú, ñ)
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings?.accent_sensitive ?? false}
            onChange={(e) =>
              void updateSettings({ accent_sensitive: e.target.checked })
            }
            className="h-4 w-4 accent-[var(--accent)]"
          />
        </label>
      </section>

      {/* Data backup & export */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
        <h2 className="text-sm font-bold">Export &amp; import</h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2.5 px-3 text-xs font-semibold hover:border-[var(--accent)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2.5 px-3 text-xs font-semibold hover:border-[var(--accent)] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" /> Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportJson}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2.5 px-3 text-xs font-semibold hover:border-[var(--accent)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Anki CSV
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            clearTranslationCache();
            setMessage('Local translation cache cleared.');
          }}
          className="text-xs text-[var(--muted)] hover:text-[var(--text)] underline cursor-pointer"
        >
          Clear local translation cache
        </button>
      </section>

      {/* Danger Zone */}
      <section className="rounded-2xl border border-red-500/30 bg-red-500/5 p-4 space-y-3">
        <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
          <AlertTriangle className="h-4 w-4" />
          <h2 className="text-sm font-bold">Danger zone</h2>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 px-3.5 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" /> Reset all data
          </button>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-red-600 dark:text-red-400">
              This permanently deletes all your shows, episodes, items, and
              review progress from Supabase.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleReset()}
                className="rounded-xl bg-red-600 text-white px-3.5 py-2 text-xs font-semibold hover:bg-red-700 cursor-pointer"
              >
                Confirm permanent reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-xl px-3 py-2 text-xs text-[var(--muted)]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </AppShell>
  );
}
